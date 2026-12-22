import {trade,recordPlant} from './market';
import {progress,lesson,saleProof,jobAction,reserved,count,type Job,type Step} from './lessons';
import {credit,socialize,type Gift,type Villager,type Location} from './village';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SleepConfirmInfo } from '../components/SleepConfirmModal';
import {
  ALMANAC_MILESTONES,
  CROP_MAP,
  CROPS,
  DECORATIONS,
  GAME_ECONOMY,
  LAND_ZONES,
  PETS,
  TOOL_UPGRADES,
  findHybridRecipe,
} from './data';
import {
  SellAllOptions,
  advanceToNextDay,
  placeDecor,
  computeSellAllPlan,
  consumeHarvestedCrop,
  createNewGameState,
  generateCustomerOrder,
  getAffectedIndices,
  getDefaultSlotIdForDecor,
  milestoneCount,
  getEffectiveGrowDays,
  getPairKey,
  getSeedPrice,
  getSellPrice,
  getTimePhaseFromEnergy,
  getTotalHarvestedOfCrop,
  isCropInSeason,
} from './engine';
import { readSaves, saveGame } from './storage';
import { soundFX } from './sound';
import {
  FloatingFeedback,
  GameState,
  ModalTab,
  PlotActionEffect,
  ToolId,
  ToolLevels,
} from './types';

// Eating bread restores stamina without rewinding the village clock.
function afterWork(prev:GameState,energy:number){
  const phases=['MORNING','AFTERNOON','EVENING','NIGHT'];
  const phase=getTimePhaseFromEnergy(energy,prev.maxEnergy);
  return phases.indexOf(phase)<phases.indexOf(prev.timePhase)?prev.timePhase:phase;
}
export type ShopTab = 'MARKET' | 'SEEDS' | 'SELL' | 'TOOLS' | 'LAND' | 'DECOR' | 'PETS';

interface ActionSideEffects {
  sounds?: (() => void)[];
  feedbacks?: {
    text: string;
    tone: FloatingFeedback['tone'];
    plotIndex?: number;
  }[];
  plotFx?: {
    plotIndex: number;
    kind: PlotActionEffect['kind'];
    golden?: boolean;
    cropId?: string;
  }[];
}

interface TransitionOutcome {
  next: GameState;
  effects?: ActionSideEffects;
}

/**
 * E-1: Centralized game state & action hook.
 * Every state transition reads from the latest committed state synchronously via `stateRef`
 * and updates React via `setState(() => next)` so rapid clicks can never read stale closure values,
 * while audio/toast/FX side effects execute deterministically once per action.
 */
export function useGameActions() {
  const [library, setLibrary] = useState(() => readSaves());
  const [savedSnapshot, setSavedSnapshot] = useState(library.state);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [state, setState] = useState(() => library.state ?? createNewGameState());
  const stateRef = useRef<GameState>(state);

  const [shopInitialTab, setShopInitialTab] = useState<ShopTab>('SEEDS');
  const [hoveredPlotIndex, setHoveredPlotIndex] = useState<number | null>(null);
  const [feedbacks, setFeedbacks] = useState<FloatingFeedback[]>([]);
  const [actionEffects, setActionEffects] = useState<PlotActionEffect[]>([]);
  const [mochiWateringBurst, setMochiWateringBurst] = useState<number[]>([]);
  const [sleepConfirmInfo, setSleepConfirmInfo] =
    useState<SleepConfirmInfo | null>(null);

  const feedbackIdRef = useRef(1);
  const effectIdRef = useRef(1);
  const timersRef = useRef(new Set<number>());
  const schedule = useCallback((action: () => void, delay: number) => {
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      action();
    }, delay);
    timersRef.current.add(id);
  }, []);
  const clearTimers = useCallback(() => {
    timersRef.current.forEach(id => window.clearTimeout(id));
    timersRef.current.clear();
  }, []);

  // Sync sound engine with state
  useEffect(() => {
    soundFX.setEnabled(state.soundEnabled);
  }, [state.soundEnabled]);

  const persist = useCallback((next: GameState) => {
    const error = saveGame(next);
    setSaveError(error);
    if (!error) setSavedSnapshot(next);
    return !error;
  }, []);

  useEffect(() => {
    if (state.screen !== 'TITLE_MENU') persist(state);
  }, [state, persist]);

  useEffect(() => clearTimers, [clearTimers]);

  const pushFeedback = useCallback(
    (text: string, tone: FloatingFeedback['tone'], plotIndex?: number) => {
      const id = feedbackIdRef.current++;
      setFeedbacks((prev) => [...prev.slice(-14), { id, text, tone, plotIndex }]);
      schedule(() => {
        setFeedbacks((prev) => prev.filter((f) => f.id !== id));
      }, 1300);
    },
    []
  );

  const pushPlotFx = useCallback(
    (
      plotIndex: number,
      kind: PlotActionEffect['kind'],
      cropId?: string,
      automatic = false, golden = false
    ) => {
      const id = effectIdRef.current++;
      setActionEffects((prev) => [
        ...prev.slice(-16),
        { id, plotIndex, kind, cropId, automatic, golden },
      ]);
      const duration = kind === 'harvest' ? 650 : 280;
      schedule(() => {
        setActionEffects((prev) => prev.filter((fx) => fx.id !== id));
      }, duration);
    },
    []
  );

  const runEffects = useCallback(
    (effects?: ActionSideEffects) => {
      if (!effects) return;
      effects.sounds?.forEach((fn) => fn());
      effects.plotFx?.forEach((fx) => pushPlotFx(fx.plotIndex, fx.kind, fx.cropId, false, fx.golden));
      effects.feedbacks?.forEach((fb) =>
        pushFeedback(fb.text, fb.tone, fb.plotIndex)
      );
    },
    [pushFeedback, pushPlotFx]
  );

  const applyTransition = useCallback(
    (compute: (prev: GameState) => TransitionOutcome) => {
      const outcome = compute(stateRef.current);
      if (outcome.next !== stateRef.current) {
        outcome.next=progress(stateRef.current,outcome.next);
        stateRef.current = outcome.next;
        setState(() => outcome.next);
      }
      runEffects(outcome.effects);
    },
    [runEffects]
  );

  // Keyboard shortcuts (1-6 switches tools; Escape is managed by ModalShell focus stack)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (state.screen !== 'PLAYING' || state.locationId!=='garden' || !state.avatar || e.repeat || e.altKey || e.metaKey || e.ctrlKey ||
        document.querySelector('[aria-modal="true"],dialog[open],[data-wardrobe]')) return;
      if (state.activeModal !== 'NONE' || sleepConfirmInfo !== null) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const toolKeys: Record<string, ToolId> = {
        '1': 'HOE',
        '2': 'SEED',
        '3': 'WATER',
        '4': 'HARVEST',
        '5': 'FERTILIZER',
        '6': 'DECOR',
      };
      const digit=e.code.startsWith('Digit')?e.code.slice(5):e.key;
      if (toolKeys[digit]) {
        const nextTool = toolKeys[digit];
        applyTransition((prev) => ({
          next: { ...prev, activeTool: nextTool },
          effects: { sounds: [() => soundFX.playClick()] },
        }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.screen, state.avatar, state.activeModal, sleepConfirmInfo, applyTransition]);

  const handleToggleSound = useCallback(() => {
    applyTransition((prev) => {
      const nextEnabled = !prev.soundEnabled;
      return {
        next: { ...prev, soundEnabled: nextEnabled },
        effects: {
          sounds: [
            () => {
              soundFX.setEnabled(nextEnabled);
              if (nextEnabled) soundFX.playClick();
            },
          ],
        },
      };
    });
  }, [applyTransition]);

  const handleStartContinue = useCallback(() => {
    applyTransition((prev) => ({
      next: {
        ...prev,
        screen: prev.lastDaySummary ? 'DAY_SUMMARY' : 'PLAYING',
      },
      effects: { sounds: [() => soundFX.playMorningChime()] },
    }));
  }, [applyTransition]);

  const replaceGarden = useCallback((next: GameState, replace=true) => {
    const error = saveGame(next, replace);
    if (error) return error;
    clearTimers();
    setFeedbacks([]);
    setActionEffects([]);
    setMochiWateringBurst([]);
    setHoveredPlotIndex(null);
    setSleepConfirmInfo(null);
    setSaveError(null);
    setSavedSnapshot(next);
    setLibrary(readSaves());
    stateRef.current = next;
    setState(next);
    soundFX.playMorningChime();
    return null;
  }, [clearTimers]);

  const handleStartNew = useCallback((avatar:import('./avatar').Avatar) => {
    const fresh = createNewGameState();
    fresh.screen = 'PLAYING';
    fresh.soundEnabled = stateRef.current.soundEnabled;
    fresh.avatar=avatar;
    return replaceGarden(fresh);
  }, [replaceGarden]);

  const handleOpenModal = useCallback(
    (tab: ModalTab) => {
      if (tab === 'SHOP') setShopInitialTab('SEEDS');
      applyTransition((prev) => ({
        next: {
          ...prev,
          activeModal: tab,
          hybridDiscoveryBanner: null,
        },
        effects: { sounds: [() => soundFX.playClick()] },
      }));
    },
    [applyTransition]
  );

  const handleCloseModal = useCallback(() => {
    applyTransition((prev) => ({
      next: {
        ...prev,
        activeModal: 'NONE',
        hybridDiscoveryBanner: null,
      },
      effects: { sounds: [() => soundFX.playClick()] },
    }));
  }, [applyTransition]);

  const handleClickExpandSign = useCallback(() => {
    setShopInitialTab('LAND');
    applyTransition((prev) => ({
      next: { ...prev, activeModal: 'SHOP' },
      effects: { sounds: [() => soundFX.playClick()] },
    }));
  }, [applyTransition]);

  const handleOpenDecorShop = useCallback(() => {
    setShopInitialTab('DECOR');
    applyTransition((prev) => ({
      next: { ...prev, activeModal: 'SHOP' },
      effects: { sounds: [() => soundFX.playClick()] },
    }));
  }, [applyTransition]);

  const handleBackToTitle = useCallback(() => {
    if (!persist(stateRef.current)) return;
    setLibrary(readSaves());
    clearTimers();
    setFeedbacks([]);
    setActionEffects([]);
    setMochiWateringBurst([]);
    applyTransition((prev) => ({
      next: { ...prev, screen: 'TITLE_MENU' },
      effects: { sounds: [() => soundFX.playClick()] },
    }));
  }, [applyTransition, persist, clearTimers]);

  const handleSkipTutorial = useCallback(() => {
    applyTransition((prev) => ({
      next: { ...prev, lesson:{...prev.lesson,status:prev.lesson.status==='completed'?'completed':'skipped',step:'done'} },
      effects: { sounds: [() => soundFX.playClick()] },
    }));
  }, [applyTransition]);

  const handleReplayTutorial = useCallback((step:Step='harvest') => {
    applyTransition((prev) => ({
      next: { ...prev, lesson:{...lesson(step),hint:prev.lesson.hint}, activeModal: 'NONE' },
      effects: { sounds: [() => soundFX.playClick()] },
    }));
  }, [applyTransition]);

  const handleSelectTool = useCallback(
    (tool: ToolId) => {
      applyTransition((prev) => ({
        next: { ...prev, activeTool: tool },
        effects: { sounds: [() => soundFX.playClick()] },
      }));
    },
    [applyTransition]
  );

  const handleSelectSeed = useCallback(
    (cropId: string) => {
      applyTransition((prev) => ({
        next: { ...prev, selectedSeedId: cropId },
        effects: { sounds: [() => soundFX.playClick()] },
      }));
    },
    [applyTransition]
  );

  const handleDismissHybridBanner = useCallback(() => {
    applyTransition((prev) => ({
      next: { ...prev, hybridDiscoveryBanner: null },
    }));
  }, [applyTransition]);

  const handleDismissSleepConfirm = useCallback(() => {
    soundFX.playClick();
    setSleepConfirmInfo(null);
  }, []);

  const executeSleep = useCallback(() => {
    setSleepConfirmInfo(null);
    setHoveredPlotIndex(null);
    applyTransition((prev) => ({
      next: advanceToNextDay(prev),
      effects: { sounds: [() => soundFX.playMorningChime()] },
    }));
  }, [applyTransition]);

  /**
   * C-5: Centralized sleep entry point (used by both TopHud and clicking Luna Cottage).
   * Opens a confirmation dialog if there are unwatered growing crops (on non-rainy days)
   * or if remaining energy is > 50%.
   */
  const requestSleep = useCallback(() => {
    const current = stateRef.current;
    const unwateredCount =
      current.weather === 'RAINY'
        ? 0
        : current.plots.filter((p) => {
            if (p.zone > current.unlockedZones || !p.cropId || p.watered) {
              return false;
            }
            const c = CROP_MAP[p.cropId];
            if (!c) return false;
            return p.growthDays < getEffectiveGrowDays(p, c);
          }).length;

    const energyPct = Math.round(
      (current.energy / Math.max(1, current.maxEnergy)) * 100
    );

    if (unwateredCount > 0 || energyPct > 50) {
      soundFX.playClick();
      setSleepConfirmInfo({ unwateredCount, energyPct });
      return;
    }

    executeSleep();
  }, [executeSleep]);

  const handleWakeUp = useCallback(() => {
    const watered = stateRef.current.lastDaySummary?.mochiWateredPlots ?? [];
    applyTransition((prev) => ({
      next: { ...prev, screen: 'PLAYING', lastDaySummary: null },
      effects: { sounds: [() => soundFX.playClick()] },
    }));

    // A-7: Mochi morning watering dash animation!
    if (watered.length > 0) {
      setMochiWateringBurst(watered);
      watered.forEach((idx, i) => {
        schedule(() => {
          pushPlotFx(idx, 'water', undefined, true);
          soundFX.playWater();
        }, 450 + i * 320);
      });
      schedule(() => {
        setMochiWateringBurst([]);
      }, 2800);
    }
  }, [applyTransition, pushPlotFx]);

  const handleClickPlot = useCallback(
    (plotIndex: number) => {
      applyTransition((prev) => {
        const plot = prev.plots[plotIndex];
        if (!plot || plot.zone > prev.unlockedZones) return { next: prev };

        const cropOnTile = plot.cropId ? CROP_MAP[plot.cropId] : null;
        const effectiveGrowDays = cropOnTile
          ? getEffectiveGrowDays(plot, cropOnTile)
          : 0;
        const isMature = Boolean(
          cropOnTile && plot.growthDays >= effectiveGrowDays
        );

        // Smart cozy harvest: clicking a mature crop ALWAYS harvests cleanly (unless in DECOR mode)
        if (
          prev.activeTool !== 'DECOR' &&
          (isMature || prev.activeTool === 'HARVEST')
        ) {
          const indices = getAffectedIndices(
            plotIndex,
            prev.tools.basket,
            prev.plots,
            prev.unlockedZones
          );
          const matureIndices = indices.filter((idx) => {
            const p = prev.plots[idx];
            const c = p.cropId ? CROP_MAP[p.cropId] : null;
            return Boolean(c && p.growthDays >= getEffectiveGrowDays(p, c));
          });

          if (matureIndices.length === 0) {
            return {
              next: prev,
              effects: {
                sounds: [() => soundFX.playWarn()],
                feedbacks: [
                  {
                    text: cropOnTile
                      ? `รอโตอีก ${Math.max(1, effectiveGrowDays - plot.growthDays)} วัน`
                      : 'ยังไม่มีผักสุกในแปลงนี้',
                    tone: 'warn',
                    plotIndex,
                  },
                ],
              },
            };
          }

          let foundSpecial = false;
          const nextPlots = [...prev.plots];
          const nextHarvested = { ...prev.harvested };
          const nextAlmanac = { ...prev.almanac };
          let newlyDiscoveredName: string | null = null;
          const fbList: NonNullable<ActionSideEffects['feedbacks']> = [];
          const fxList: NonNullable<ActionSideEffects['plotFx']> = [];

          matureIndices.forEach((idx) => {
            const p = nextPlots[idx];
            if (!p.cropId) return;
            const c = CROP_MAP[p.cropId];
            if (!c) return;

            const prevStock = nextHarvested[p.cropId] ?? { normal: 0, golden: 0 };
            nextHarvested[p.cropId] = {
              normal: prevStock.normal + (p.quality === 'normal' ? 1 : 0),
              golden: prevStock.golden + (p.quality === 'golden' ? 1 : 0),
            };

            const prevAlm = nextAlmanac[p.cropId] ?? {
              discovered: false,
              harvestedCount: 0,
              bestQuality: null,
            };
            if (!prevAlm.discovered) {
              newlyDiscoveredName = c.nameTh;
              foundSpecial = true;
            }
            if (p.quality === 'golden' || c.isHybrid) {
              foundSpecial = true;
            }

            nextAlmanac[p.cropId] = {
              discovered: true,
              harvestedCount: prevAlm.harvestedCount + 1,
              bestQuality:
                prevAlm.bestQuality === 'golden' || p.quality === 'golden'
                  ? 'golden'
                  : 'normal',
            };

            fxList.push({ plotIndex: idx, kind: 'harvest', cropId: c.id, golden:p.quality==='golden' });
            fbList.push({
              text:
                p.quality === 'golden' ? `★ ${c.nameTh} +1` : `${c.nameTh} +1`,
              tone: p.quality === 'golden' ? 'coin' : 'grow',
              plotIndex: idx,
            });

            nextPlots[idx] = {
              ...p,
              cropId: null,
              growthDays: 0,
              seasonPenalty: 0,
              fertilized: false,
              quality: 'normal',
            };
          });

          if (newlyDiscoveredName) {
            fbList.push({
              text: `บันทึกลงสมุดภาพแล้ว: ${newlyDiscoveredName}!`,
              tone: 'magic',
            });
          }

          return {
            next: {
              ...prev,
              plots: nextPlots,
              harvested: nextHarvested,
              almanac: nextAlmanac,
              todayStats: {
                ...prev.todayStats,
                harvestedCount:
                  prev.todayStats.harvestedCount + matureIndices.length,
              },
            },
            effects: {
              sounds: [() => soundFX.playHarvest(foundSpecial)],
              plotFx: fxList,
              feedbacks: fbList,
            },
          };
        }

        if (prev.activeTool === 'DECOR') {
          return {
            next: prev,
            effects: {
              sounds: [() => soundFX.playClick()],
              feedbacks: [
                {
                  text: 'คลิกจุดวางโปร่งแสงรอบสวนเพื่อจัดวางของตกแต่งนะ',
                  tone: 'magic',
                },
              ],
            },
          };
        }

        // HOE TOOL
        if (prev.activeTool === 'HOE') {
          const indices = getAffectedIndices(
            plotIndex,
            prev.tools.hoe,
            prev.plots,
            prev.unlockedZones
          );
          const untilled = indices.filter((idx) => !prev.plots[idx].tilled);

          if (untilled.length === 0) {
            return {
              next: prev,
              effects: {
                sounds: [() => soundFX.playWarn()],
                feedbacks: [
                  { text: 'แปลงนี้พรวนดินไว้แล้ว', tone: 'warn', plotIndex },
                ],
              },
            };
          }

          const energyCost = prev.tools.hoe === 3 ? 2 : 1;
          if (prev.energy < energyCost) {
            return {
              next: prev,
              effects: {
                sounds: [() => soundFX.playWarn()],
                feedbacks: [
                  {
                    text: 'พลังงานหมดแล้ว! กดเข้านอนข้ามวันนะ',
                    tone: 'warn',
                    plotIndex,
                  },
                ],
              },
            };
          }

          const nextPlots = [...prev.plots];
          const fxList: NonNullable<ActionSideEffects['plotFx']> = [];
          untilled.forEach((idx) => {
            nextPlots[idx] = {
              ...nextPlots[idx],
              tilled: true,
              watered: prev.weather === 'RAINY',
            };
            fxList.push({ plotIndex: idx, kind: 'hoe' });
          });

          const nextEnergy = Math.max(0, prev.energy - energyCost);
          return {
            next: {
              ...prev,
              plots: nextPlots,
              energy: nextEnergy,
              timePhase: afterWork(prev,nextEnergy),
            },
            effects: {
              sounds: [() => soundFX.playTill()],
              plotFx: fxList,
              feedbacks: [
                {
                  text:
                    untilled.length > 1
                      ? `พรวนดิน ${untilled.length} แปลง`
                      : 'พรวนดินแล้ว',
                  tone: 'grow',
                  plotIndex,
                },
              ],
            },
          };
        }

        // SEED TOOL
        if (prev.activeTool === 'SEED') {
          const seedId = prev.selectedSeedId;
          const seedCount = prev.seeds[seedId] ?? 0;
          const cropDef = CROP_MAP[seedId];

          if (!cropDef || seedCount <= 0) {
            return {
              next: prev,
              effects: {
                sounds: [() => soundFX.playWarn()],
                feedbacks: [
                  {
                    text: 'เมล็ดหมดแล้ว ซื้อเพิ่มที่ร้านค้านะ',
                    tone: 'warn',
                    plotIndex,
                  },
                ],
              },
            };
          }

          if (plot.cropId) {
            return {
              next: prev,
              effects: {
                sounds: [() => soundFX.playWarn()],
                feedbacks: [
                  { text: 'แปลงนี้มีผักปลูกอยู่แล้ว', tone: 'warn', plotIndex },
                ],
              },
            };
          }

          const needsTill = !plot.tilled;
          const energyCost = needsTill ? 1 : 0;
          if (prev.energy < energyCost) {
            return {
              next: prev,
              effects: {
                sounds: [() => soundFX.playWarn()],
                feedbacks: [
                  {
                    text: 'พลังงานหมดแล้ว! กดเข้านอนข้ามวันนะ',
                    tone: 'warn',
                    plotIndex,
                  },
                ],
              },
            };
          }

          const inSeason = isCropInSeason(cropDef, prev.season);
          const seasonPenalty: 0 | 1 = inSeason ? 0 : 1;

          const nextPlots = [...prev.plots];
          nextPlots[plotIndex] = {
            ...plot,
            tilled: true,
            watered: plot.watered || prev.weather === 'RAINY',
            cropId: seedId,
            growthDays: 0,
            seasonPenalty,
            quality: 'normal',
          };

          const nextSeeds = {
            ...prev.seeds,
            [seedId]: seedCount - 1,
          };
          let nextSelectedSeed = seedId;
          if (nextSeeds[seedId] <= 0) {
            const fallback = CROPS.find((c) => (nextSeeds[c.id] ?? 0) > 0);
            if (fallback) nextSelectedSeed = fallback.id;
          }

          const nextEnergy = Math.max(0, prev.energy - energyCost);
          return {
            next: {
              ...prev,
              plots: nextPlots,
              seeds: nextSeeds,
              market:recordPlant(prev.market,prev.season,seedId),
              selectedSeedId: nextSelectedSeed,
              energy: nextEnergy,
              timePhase: afterWork(prev,nextEnergy),
            },
            effects: {
              sounds: [() => soundFX.playPlant()],
              plotFx: [{ plotIndex, kind: 'plant' }],
              feedbacks: [
                {
                  text: inSeason
                    ? `ปลูก${cropDef.nameTh}`
                    : 'นอกฤดู — โตช้าลง +1 วัน',
                  tone: inSeason ? 'grow' : 'warn',
                  plotIndex,
                },
              ],
            },
          };
        }

        // WATERING CAN TOOL
        if (prev.activeTool === 'WATER') {
          const indices = getAffectedIndices(
            plotIndex,
            prev.tools.water,
            prev.plots,
            prev.unlockedZones
          );
          const dryTilled = indices.filter(
            (idx) => prev.plots[idx].tilled && !prev.plots[idx].watered
          );

          if (dryTilled.length === 0) {
            return {
              next: prev,
              effects: {
                sounds: [() => soundFX.playWarn()],
                feedbacks: [
                  {
                    text: plot.tilled
                      ? 'แปลงนี้ชุ่มน้ำอยู่แล้ว'
                      : 'ต้องพรวนดินก่อนรดน้ำนะ',
                    tone: 'warn',
                    plotIndex,
                  },
                ],
              },
            };
          }

          // C-6: Watering Can Lv.3 — every 3rd use costs 0 energy
          const isLv3 = prev.tools.water === 3;
          const nextWaterLv3Uses = isLv3
            ? prev.waterLv3Uses + 1
            : prev.waterLv3Uses;
          const isFreeWater = isLv3 && nextWaterLv3Uses % 3 === 0;
          const energyCost = isFreeWater ? 0 : 1;

          if (prev.energy < energyCost) {
            return {
              next: prev,
              effects: {
                sounds: [() => soundFX.playWarn()],
                feedbacks: [
                  {
                    text: 'พลังงานหมดแล้ว! กดเข้านอนข้ามวันนะ',
                    tone: 'warn',
                    plotIndex,
                  },
                ],
              },
            };
          }

          const nextPlots = [...prev.plots];
          const fxList: NonNullable<ActionSideEffects['plotFx']> = [];
          dryTilled.forEach((idx) => {
            nextPlots[idx] = { ...nextPlots[idx], watered: true };
            fxList.push({ plotIndex: idx, kind: 'water' });
          });

          const nextEnergy = Math.max(0, prev.energy - energyCost);
          return {
            next: {
              ...prev,
              plots: nextPlots,
              energy: nextEnergy,
              waterLv3Uses: nextWaterLv3Uses,
              timePhase: afterWork(prev,nextEnergy),
            },
            effects: {
              sounds: [() => soundFX.playWater()],
              plotFx: fxList,
              feedbacks: [
                {
                  text: isFreeWater
                    ? 'รดน้ำฟรี! (ประหยัดพลังงาน)'
                    : dryTilled.length > 1
                    ? `รดน้ำ ${dryTilled.length} แปลง`
                    : 'รดน้ำชุ่มฉ่ำ!',
                  tone: 'water',
                  plotIndex,
                },
              ],
            },
          };
        }

        // FERTILIZER TOOL
        if (prev.activeTool === 'FERTILIZER') {
          if (prev.fertilizerCount <= 0) {
            return {
              next: prev,
              effects: {
                sounds: [() => soundFX.playWarn()],
                feedbacks: [
                  {
                    text: 'ปุ๋ยหมดแล้ว ซื้อเพิ่มที่ร้านค้านะ',
                    tone: 'warn',
                    plotIndex,
                  },
                ],
              },
            };
          }
          if (!plot.tilled) {
            return {
              next: prev,
              effects: {
                sounds: [() => soundFX.playWarn()],
                feedbacks: [
                  { text: 'พรวนดินก่อนใส่ปุ๋ยนะ', tone: 'warn', plotIndex },
                ],
              },
            };
          }
          if (plot.fertilized) {
            return {
              next: prev,
              effects: {
                sounds: [() => soundFX.playWarn()],
                feedbacks: [
                  { text: 'แปลงนี้ใส่ปุ๋ยวิเศษแล้ว', tone: 'warn', plotIndex },
                ],
              },
            };
          }

          const nextPlots = [...prev.plots];
          nextPlots[plotIndex] = { ...plot, fertilized: true };
          return {
            next: {
              ...prev,
              plots: nextPlots,
              fertilizerCount: prev.fertilizerCount - 1,
            },
            effects: {
              sounds: [() => soundFX.playPlant()],
              plotFx: [{ plotIndex, kind: 'fertilizer' }],
              feedbacks: [
                { text: 'ใส่ปุ๋ยวิเศษ! โตไว x2', tone: 'magic', plotIndex },
              ],
            },
          };
        }

        return { next: prev };
      });
    },
    [applyTransition]
  );

  // Petting adorable farm companions
  const handlePetClick = useCallback(
    (petId: 'mochi' | 'pangpond' | 'marmalade') => {
      applyTransition((prev) => {
        const petState = prev.pets[petId];
        const petDef = PETS.find((p) => p.id === petId);
        if (!petState.owned || !petDef) return { next: prev };

        if (petState.pettedToday) {
          return {
            next: prev,
            effects: {
              sounds: [() => soundFX.playPetHeart()],
              feedbacks: [
                {
                  text: `${petDef.nameTh} กำลังอารมณ์ดีสุดๆ ♥`,
                  tone: 'magic',
                },
              ],
            },
          };
        }

        const lanternBonus = prev.placedDecors.includes('garden_lantern')
          ? GAME_ECONOMY.lanternPetEnergyBonus
          : 0;
        let bonusCoins = 0;
        let bonusEnergy = lanternBonus;
        let bonusFert = 0;
        let message = '';

        if (petId === 'mochi') {
          bonusEnergy += GAME_ECONOMY.mochiPetEnergy;
          message = `ลูบหัวน้องโมจิ ♥ พลังงาน +${bonusEnergy}`;
        } else if (petId === 'pangpond') {
          bonusCoins = GAME_ECONOMY.pangpondPetCoins;
          message = `ลูบหัวน้องปังปอนด์ ♥ รับเหรียญนำโชค +${bonusCoins}${
            lanternBonus > 0 ? ` · พลังงาน +${lanternBonus}` : ''
          }`;
        } else {
          bonusFert = 1;
          message = `ลูบหัวน้องมาร์มาเลด ♥ รับปุ๋ยวิเศษ +1${
            lanternBonus > 0 ? ` · พลังงาน +${lanternBonus}` : ''
          }`;
        }

        const nextEnergy = Math.min(prev.maxEnergy, prev.energy + bonusEnergy);
        return {
          next: {
            ...prev,
            coins: prev.coins + bonusCoins,
            energy: nextEnergy,
            timePhase: afterWork(prev,nextEnergy),
            fertilizerCount: prev.fertilizerCount + bonusFert,
            todayStats: {
              ...prev.todayStats,
              coinsEarned: prev.todayStats.coinsEarned + bonusCoins,
            },
            pets: {
              ...prev.pets,
              [petId]: {
                ...prev.pets[petId],
                pettedToday: true,
                affection: prev.pets[petId].affection + 1,
              },
            },
          },
          effects: {
            sounds: [() => soundFX.playPetHeart()],
            feedbacks: [{ text: message, tone: 'magic' }],
          },
        };
      });
    },
    [applyTransition]
  );

  // A-6: Assign/remove decoration on a specific scene slot
  const confirmReplacement = (old: string | undefined, id: string | null) =>
    !old || !id || old === id || window.confirm('ช่องนี้มีของอยู่แล้ว เก็บชิ้นเดิมเข้าคลังแล้ววางชิ้นใหม่ไหม?');

  const handleAssignDecorToSlot = useCallback(
    (slotId: string, decorId: string | null) => {
      const old = stateRef.current.decorSlots[slotId];
      if (!confirmReplacement(old, decorId)) return;
      applyTransition(prev => ({
        next: placeDecor(prev, slotId, decorId, old),
        effects: { sounds: [() => soundFX.playClick()] },
      }));
    }, [applyTransition]
  );

  // Shop Handlers
  const handleBuySeed = useCallback(
    (cropId: string, qty: number) => {
      applyTransition((prev) => {
        const crop = CROP_MAP[cropId];
        if (!crop || (qty!==1 && qty!==5) || (crop.unlockRule==='discovery'&&!prev.almanac[cropId]?.discovered))return {next:prev};
        const cost = getSeedPrice(crop, prev.season, qty);
        if (prev.coins < cost) return { next: prev };

        return {
          next: {
            ...prev,
            coins: prev.coins - cost,
            seeds: {
              ...prev.seeds,
              [cropId]: (prev.seeds[cropId] ?? 0) + qty,
            },
            selectedSeedId: cropId,
          },
          effects: { sounds: [() => soundFX.playCoin()] },
        };
      });
    },
    [applyTransition]
  );

  const handleBuyFertilizer = useCallback(
    (qty: number) => {
      applyTransition((prev) => {
        if(qty!==1 && qty!==5)return {next:prev};
        const cost =
          qty === 5
            ? GAME_ECONOMY.fertilizerPrice5
            : GAME_ECONOMY.fertilizerPrice1 * qty;
        if (prev.coins < cost) return { next: prev };

        return {
          next: {
            ...prev,
            coins: prev.coins - cost,
            fertilizerCount: prev.fertilizerCount + qty,
          },
          effects: { sounds: [() => soundFX.playCoin()] },
        };
      });
    },
    [applyTransition]
  );

  const handleSellCrop = useCallback(
    (cropId: string, quality: 'normal' | 'golden', qty: number) => {
      applyTransition((prev) => {
        const crop = CROP_MAP[cropId];
        const stock = prev.harvested[cropId];
        if (!crop || !stock || !Number.isSafeInteger(qty) || qty<=0 || count(prev,cropId)-qty<reserved(prev,cropId) || stock[quality] < qty) return { next: prev };

        const earned = getSellPrice(crop, quality, prev) * qty;
        return {
          next: {
            ...prev,
            lesson:saleProof(prev,earned,qty),
            coins: prev.coins + earned,
            harvested: {
              ...prev.harvested,
              [cropId]: {
                ...prev.harvested[cropId],
                [quality]: prev.harvested[cropId][quality] - qty,
              },
            },
            todayStats: {
              ...prev.todayStats,
              coinsEarned: prev.todayStats.coinsEarned + earned,
            },
          },
          effects: { sounds: [() => soundFX.playCoin()] },
        };
      });
    },
    [applyTransition]
  );

  const handleSellAllCrops = useCallback(
    (options: SellAllOptions) => {
      applyTransition((prev) => {
        const plan = computeSellAllPlan(prev, options);
        if (plan.totalEarned <= 0) return { next: prev };

        return {
          next: {
            ...prev,
            lesson:saleProof(prev,plan.totalEarned,plan.soldCount),
            coins: prev.coins + plan.totalEarned,
            harvested: plan.nextHarvested,
            todayStats: {
              ...prev.todayStats,
              coinsEarned: prev.todayStats.coinsEarned + plan.totalEarned,
            },
          },
          effects: { sounds: [() => soundFX.playCoin()] },
        };
      });
    },
    [applyTransition]
  );

  const handleUpgradeTool = useCallback(
    (tool: keyof ToolLevels) => {
      applyTransition((prev) => {
        const currentLv = prev.tools[tool];
        if (currentLv >= 3) return { next: prev };
        const nextTier = TOOL_UPGRADES[tool][currentLv];
        if (!nextTier || prev.coins < nextTier.price) return { next: prev };

        return {
          next: {
            ...prev,
            coins: prev.coins - nextTier.price,
            tools: {
              ...prev.tools,
              [tool]: nextTier.level,
            },
          },
          effects: { sounds: [() => soundFX.playHybridSuccess()] },
        };
      });
    },
    [applyTransition]
  );

  const handleUnlockZone = useCallback(
    (zone: 2 | 3 | 4) => {
      applyTransition((prev) => {
        const def = LAND_ZONES.find((z) => z.zone === zone);
        if (!def || prev.unlockedZones + 1 !== zone || prev.coins < def.price) {
          return { next: prev };
        }
        return {
          next: {
            ...prev,
            coins: prev.coins - def.price,
            unlockedZones: zone,
          },
          effects: { sounds: [() => soundFX.playHybridSuccess()] },
        };
      });
    },
    [applyTransition]
  );

  const handleBuyOrToggleDecor = useCallback(
    (decorId: string) => {
      const def = DECORATIONS.find(d => d.id === decorId);
      if (!def) return;
      const slot = getDefaultSlotIdForDecor(decorId);
      const current = stateRef.current;
      const old = current.decorSlots[slot];
      const existing = Object.keys(current.decorSlots).find(k => current.decorSlots[k] === decorId);
      if (!existing && !confirmReplacement(old, decorId)) return;
      applyTransition(prev => {
        if (existing) return { next: placeDecor(prev, existing, null), effects: { sounds: [() => soundFX.playClick()] } };
        const buy = !prev.ownedDecors.includes(decorId);
        if (buy && prev.coins < def.price) return { next: prev };
        const extra = decorId === 'flower_bed' ? GAME_ECONOMY.flowerBedMaxEnergy : 0;
        const purchased = buy ? {
          ...prev, coins: prev.coins - def.price,
          maxEnergy: prev.maxEnergy + extra, energy: prev.energy + extra,
          ownedDecors: [...prev.ownedDecors, decorId],
        } : prev;
        const next = placeDecor(purchased, slot, decorId, old);
        if (next === purchased) return { next: prev };
        return { next, effects: { sounds: [() => buy ? soundFX.playCoin() : soundFX.playClick()] } };
      });
    }, [applyTransition]
  );

  const handleAdoptPet = useCallback(
    (petId: 'mochi' | 'pangpond' | 'marmalade') => {
      applyTransition((prev) => {
        const def = PETS.find((p) => p.id === petId);
        if (!def || prev.pets[petId].owned || prev.coins < def.price) {
          return { next: prev };
        }
        return {
          next: {
            ...prev,
            coins: prev.coins - def.price,
            pets: {
              ...prev.pets,
              [petId]: {
                ...prev.pets[petId],
                owned: true,
                affection: 1,
              },
            },
          },
          effects: { sounds: [() => soundFX.playHybridSuccess()] },
        };
      });
    },
    [applyTransition]
  );

  // Orders Handlers
  const handleDeliverOrder = useCallback(
    (orderId: string) => {
      applyTransition((prev) => {
        const order = prev.orders.find((o) => o.id === orderId);
        if (!order) return { next: prev };

        const canFulfill = order.items.every(
          (it) => getTotalHarvestedOfCrop(prev.harvested, it.cropId) >= it.count
        );
        if (!canFulfill) return { next: prev };

        let nextHarvested = { ...prev.harvested };
        for (const item of order.items) {
          const updated = consumeHarvestedCrop(
            nextHarvested,
            item.cropId,
            item.count
          );
          if (!updated) return { next: prev };
          nextHarvested = updated;
        }

        const hasFenceBonus = prev.placedDecors.includes('white_fence');
        const earnedCoins = hasFenceBonus
          ? Math.round(order.rewardCoins * (1 + GAME_ECONOMY.whiteFenceOrderBonus))
          : order.rewardCoins;

        const discoveredIds = Object.entries(prev.almanac)
          .filter(([, e]) => e.discovered)
          .map(([id]) => id);

        const replacement = generateCustomerOrder(
          prev.season,
          discoveredIds,
          prev.ordersCompletedTotal + prev.day + 1
        );

        const nextSeeds = { ...prev.seeds };
        if (order.rewardSeedId && order.rewardSeedCount) {
          nextSeeds[order.rewardSeedId] =
            (nextSeeds[order.rewardSeedId] ?? 0) + order.rewardSeedCount;
        }

        return {
          next: {
            ...prev,
            coins: prev.coins + earnedCoins,
            fertilizerCount: prev.fertilizerCount + order.rewardFertilizer,
            harvested: nextHarvested,
            seeds: nextSeeds,
            orders: prev.orders.map((o) => (o.id === orderId ? replacement : o)),
            bonds:credit(prev.bonds,order),
            ordersCompletedTotal: prev.ordersCompletedTotal + 1,
            todayStats: {
              ...prev.todayStats,
              coinsEarned: prev.todayStats.coinsEarned + earnedCoins,
              ordersCompleted: prev.todayStats.ordersCompleted + 1,
            },
          },
          effects: {
            sounds: [() => soundFX.playHarvest(true)],
            feedbacks: [
              { text: `ส่งออเดอร์สำเร็จ! +${earnedCoins} เหรียญ`, tone: 'coin' },
            ],
          },
        };
      });
    },
    [applyTransition]
  );

  const handleRefreshOrder = useCallback(
    (orderId: string) => {
      applyTransition((prev) => {
        if (prev.coins < GAME_ECONOMY.orderRefreshCost) return { next: prev };
        const discoveredIds = Object.entries(prev.almanac)
          .filter(([, e]) => e.discovered)
          .map(([id]) => id);
        const replacement = generateCustomerOrder(
          prev.season,
          discoveredIds,
          Math.floor(Math.random() * 100)
        );
        return {
          next: {
            ...prev,
            coins: prev.coins - GAME_ECONOMY.orderRefreshCost,
            orders: prev.orders.map((o) => (o.id === orderId ? replacement : o)),
          },
          effects: { sounds: [() => soundFX.playClick()] },
        };
      });
    },
    [applyTransition]
  );

  // Hybrid Greenhouse Breeding Handler (C-2: fail counter, tried pairs, optional fertilizer boost)
  const handleBreed = useCallback(
    (cropA: string, cropB: string, useFertilizerBoost = false) => {
      applyTransition((prev) => {
        const afterA = consumeHarvestedCrop(prev.harvested, cropA, 1);
        if (!afterA) return { next: prev };
        const afterB = consumeHarvestedCrop(afterA, cropB, 1);
        if (!afterB) return { next: prev };

        const match = findHybridRecipe(cropA, cropB);
        if (!match) {
          const pairKey = getPairKey(cropA, cropB);
          return {
            next: {
              ...prev,
              harvested: afterB,
              fertilizerCount: prev.fertilizerCount + 1,
              breedFailCount: prev.breedFailCount + 1,
              triedPairs: prev.triedPairs.includes(pairKey)
                ? prev.triedPairs
                : [...prev.triedPairs, pairKey],
              hybridDiscoveryBanner: null,
            },
            effects: {
              sounds: [() => soundFX.playPlant()],
              feedbacks: [
                {
                  text: 'คู่นี้ยังไม่เกิดพันธุ์ใหม่ ได้ปุ๋ยวิเศษ ×1 คืน — ลองคู่อื่นดูนะ',
                  tone: 'magic',
                },
              ],
            },
          };
        }

        const isNew = !prev.almanac[match.id]?.discovered;
        const bonusSeed = prev.pets.marmalade.owned;
        const fertilizerBonus = useFertilizerBoost && prev.fertilizerCount >= 1;
        const totalSeeds = 2 + (bonusSeed ? 1 : 0) + (fertilizerBonus ? 1 : 0);

        return {
          next: {
            ...prev,
            harvested: afterB,
            fertilizerCount: fertilizerBonus
              ? Math.max(0, prev.fertilizerCount - 1)
              : prev.fertilizerCount,
            breedFailCount: isNew ? 0 : prev.breedFailCount,
            seeds: {
              ...prev.seeds,
              [match.id]: (prev.seeds[match.id] ?? 0) + totalSeeds,
            },
            selectedSeedId: match.id,
            almanac: {
              ...prev.almanac,
              [match.id]: {
                ...prev.almanac[match.id],
                discovered: true,
              },
            },
            hybridDiscoveryBanner: {
              cropId: match.id,
              isNew,
              bonusSeed,
              fertilizerBonus,
              totalSeeds,
            },
          },
          effects: { sounds: [() => soundFX.playHybridSuccess()] },
        };
      });
    },
    [applyTransition]
  );

  // Almanac Milestone Reward Claim Handler
  const handleClaimMilestone = useCallback(
    (milestoneId: string) => {
      applyTransition((prev) => {
        const m = ALMANAC_MILESTONES.find((item) => item.id === milestoneId);
        if (!m) return { next: prev };
        const discoveredCount = milestoneCount(prev.almanac,m.targetCount);
        if (
          discoveredCount < m.targetCount ||
          prev.claimedMilestones.includes(milestoneId)
        ) {
          return { next: prev };
        }

        const nextSeeds = { ...prev.seeds };
        if (m.rewardSeedId && m.rewardSeedCount) {
          nextSeeds[m.rewardSeedId] =
            (nextSeeds[m.rewardSeedId] ?? 0) + m.rewardSeedCount;
        }
        const extraEnergy = m.rewardMaxEnergy ?? 0;

        return {
          next: {
            ...prev,
            coins: prev.coins + m.rewardCoins,
            fertilizerCount: prev.fertilizerCount + (m.rewardFertilizer ?? 0),
            maxEnergy: prev.maxEnergy + extraEnergy,
            energy: prev.energy + extraEnergy,
            seeds: nextSeeds,
            permanentSellBonus:
              prev.permanentSellBonus + (m.rewardSellBonus ?? 0),
            claimedMilestones: [...prev.claimedMilestones, milestoneId],
            todayStats: {
              ...prev.todayStats,
              coinsEarned: prev.todayStats.coinsEarned + m.rewardCoins,
            },
          },
          effects: {
            sounds: [() => soundFX.playHybridSuccess()],
            feedbacks: [
              { text: `รับรางวัลสมุดภาพ: ${m.titleTh}!`, tone: 'coin' },
            ],
          },
        };
      });
    },
    [applyTransition]
  );

  return {
    state,
    savedSnapshot: savedSnapshot ?? null,
    library, replaceGarden, saveError, retry: () => persist(stateRef.current),
    shopInitialTab,
    hoveredPlotIndex,
    setHoveredPlotIndex,
    feedbacks,
    actionEffects,
    mochiWateringBurst,
    sleepConfirmInfo,
    actions: {
      handleToggleSound,
      handleStartContinue,
      handleStartNew,
      handleOpenModal,
      handleCloseModal,
      travel:(locationId:Location,spawnId='entrance')=>applyTransition(prev=>({
        next:{...prev,locationId,spawnId,activeModal:'NONE'},
      })),
      greet:(id:Villager,gift?:Gift)=>applyTransition(prev=>({next:socialize(prev,id,gift)})),
      handleClickExpandSign,
      handleOpenDecorShop,
      handleBackToTitle,
      handleSkipTutorial,
      revealPair:()=>applyTransition(prev=>({next:{...prev,lesson:{...prev.lesson,hint:true}}})),
      job:(id:Job,action:'accept'|'find'|'deliver',round:number)=>applyTransition(prev=>({next:jobAction(prev,id,action,round)})),
      handleReplayTutorial,
      handleSelectTool,
      handleSelectSeed,
      handleDismissHybridBanner,
      handleDismissSleepConfirm,
      executeSleep,
      requestSleep,
      handleWakeUp,
      handleClickPlot,
      handlePetClick,
      handleAssignDecorToSlot,
      openMarket:()=>{
        setShopInitialTab('MARKET');
        applyTransition(prev=>({next:{...prev,activeModal:'SHOP'}}));
      },
      trade:(key:string,day:number)=>applyTransition(prev=>{
        const next=trade(prev,key,day);
        return next===prev?{next}:{next,effects:{sounds:[()=>soundFX.playCoin()]}};
      }),
      handleBuySeed,
      handleBuyFertilizer,
      handleSellCrop,
      handleSellAllCrops,
      handleUpgradeTool,
      handleUnlockZone,
      handleBuyOrToggleDecor,
      handleAdoptPet,
      handleDeliverOrder,
      handleRefreshOrder,
      handleBreed,
      handleClaimMilestone,
    },
  };
}
