/**
 * Phase D-6: Balance Simulation Script for Luna Garden
 * Run via: npx tsx scripts/balance-sim.ts
 *
 * Simulates a casual-greedy player over 60 days using src/game/engine.ts directly
 * across multiple deterministic RNG seeds, then compares progression milestones
 * against Phase D-2 target windows.
 */

import {
  ALMANAC_MILESTONES,
  BASE_CROPS,
  CROP_MAP,
  CROPS,
  DAYS_PER_SEASON,
  DECORATIONS,
  GAME_ECONOMY,
  HYBRID_CROPS,
  LAND_ZONES,
  PETS,
  TOOL_UPGRADES,
  findHybridRecipe,
} from '../src/game/data';
import {
  advanceToNextDay,
  computeSellAllPlan,
  consumeHarvestedCrop,
  createNewGameState,
  generateCustomerOrder,
  getAffectedIndices,
  getDiscoveredCount,
  getEffectiveGrowDays,
  getPairKey,
  getSeedPrice,
  getSellPrice,
  getTotalHarvestedOfCrop,
  isCropInSeason,
} from '../src/game/engine';
import { GameState, ToolLevels } from '../src/game/types';

// Mulberry32 deterministic PRNG for reproducible simulation runs
function makeSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SimMetrics {
  firstLandDay: number | null;
  allLandDay: number | null;
  allToolsLv2Day: number | null;
  firstHybridDay: number | null;
  allHybridsDay: number | null;
  allShopBoughtDay: number | null;
  fullCompletionDay: number | null;
  finalCoins: number;
  finalDiscovered: number;
  finalHybrids: number;
  ordersDone: number;
}

const MAX_DAYS = 60;
const RUN_SEEDS = 20;

function getUnlockedPlots(state: GameState) {
  return state.plots.filter((p) => p.zone <= state.unlockedZones);
}

function getAllShopBought(state: GameState): boolean {
  const landDone = state.unlockedZones >= 4;
  const toolsDone =
    state.tools.hoe === 3 && state.tools.water === 3 && state.tools.basket === 3;
  const petsDone =
    state.pets.mochi.owned &&
    state.pets.pangpond.owned &&
    state.pets.marmalade.owned;
  const decorsDone = DECORATIONS.every((d) => state.ownedDecors.includes(d.id));
  return landDone && toolsDone && petsDone && decorsDone;
}

function simulateRun(seed: number): SimMetrics {
  const origRandom = Math.random;
  Math.random = makeSeededRandom(seed);

  try {
    let state = createNewGameState();
    state.screen = 'PLAYING';
    state.tutorialStep = null;

    const metrics: SimMetrics = {
      firstLandDay: null,
      allLandDay: null,
      allToolsLv2Day: null,
      firstHybridDay: null,
      allHybridsDay: null,
      allShopBoughtDay: null,
      fullCompletionDay: null,
      finalCoins: 0,
      finalDiscovered: 0,
      finalHybrids: 0,
      ordersDone: 0,
    };

    // Track realistic riddle solving: casual player tries breeding once every 1-2 days
    let breedCooldown = 0;

    for (let dayLoop = 1; dayLoop <= MAX_DAYS; dayLoop++) {
      // 1. Pet all owned pets once per day
      const lanternBonus = state.placedDecors.includes('garden_lantern')
        ? GAME_ECONOMY.lanternPetEnergyBonus
        : 0;
      (['mochi', 'pangpond', 'marmalade'] as const).forEach((petId) => {
        if (!state.pets[petId].owned || state.pets[petId].pettedToday) return;
        let eGain = lanternBonus;
        if (petId === 'mochi') eGain += GAME_ECONOMY.mochiPetEnergy;
        if (petId === 'pangpond') {
          state.coins += GAME_ECONOMY.pangpondPetCoins;
          state.todayStats.coinsEarned += GAME_ECONOMY.pangpondPetCoins;
        }
        if (petId === 'marmalade') {
          state.fertilizerCount += 1;
        }
        state.energy = Math.min(state.maxEnergy, state.energy + eGain);
        state.pets[petId].pettedToday = true;
        state.pets[petId].affection += 1;
      });

      // 2. Harvest all mature plots (respecting basket AoE, harvesting costs 0 energy)
      for (const plot of getUnlockedPlots(state)) {
        if (!plot.cropId) continue;
        const crop = CROP_MAP[plot.cropId];
        if (!crop) continue;
        if (plot.growthDays >= getEffectiveGrowDays(plot, crop)) {
          const prevStock = state.harvested[crop.id] ?? { normal: 0, golden: 0 };
          state.harvested[crop.id] = {
            normal: prevStock.normal + (plot.quality === 'normal' ? 1 : 0),
            golden: prevStock.golden + (plot.quality === 'golden' ? 1 : 0),
          };
          const prevAlm = state.almanac[crop.id];
          state.almanac[crop.id] = {
            discovered: true,
            harvestedCount: prevAlm.harvestedCount + 1,
            bestQuality:
              prevAlm.bestQuality === 'golden' || plot.quality === 'golden'
                ? 'golden'
                : 'normal',
          };
          state.plots[plot.index] = {
            ...plot,
            cropId: null,
            growthDays: 0,
            seasonPenalty: 0,
            fertilized: false,
            quality: 'normal',
          };
          state.todayStats.harvestedCount += 1;
        }
      }

      // 3. Deliver fulfillable customer orders
      const hasFence = state.placedDecors.includes('white_fence');
      for (let i = 0; i < state.orders.length; i++) {
        const ord = state.orders[i];
        const canDeliver = ord.items.every(
          (it) => getTotalHarvestedOfCrop(state.harvested, it.cropId) >= it.count
        );
        if (!canDeliver) continue;
        let nextHarvested = { ...state.harvested };
        let ok = true;
        for (const it of ord.items) {
          const updated = consumeHarvestedCrop(nextHarvested, it.cropId, it.count);
          if (!updated) {
            ok = false;
            break;
          }
          nextHarvested = updated;
        }
        if (!ok) continue;
        state.harvested = nextHarvested;
        const coins = hasFence
          ? Math.round(ord.rewardCoins * (1 + GAME_ECONOMY.whiteFenceOrderBonus))
          : ord.rewardCoins;
        state.coins += coins;
        state.todayStats.coinsEarned += coins;
        state.fertilizerCount += ord.rewardFertilizer;
        if (ord.rewardSeedId && ord.rewardSeedCount) {
          state.seeds[ord.rewardSeedId] =
            (state.seeds[ord.rewardSeedId] ?? 0) + ord.rewardSeedCount;
        }
        state.ordersCompletedTotal += 1;
        state.todayStats.ordersCompleted += 1;
        const discIds = Object.entries(state.almanac)
          .filter(([, e]) => e.discovered)
          .map(([id]) => id);
        state.orders[i] = generateCustomerOrder(
          state.season,
          discIds,
          state.ordersCompletedTotal + state.day + 1
        );
      }

      // 4. Hybrid breeding (normal player: discovers greenhouse around Day 4–5 and experiments regularly)
      if (breedCooldown > 0) breedCooldown--;
      if (state.day >= 4 && breedCooldown === 0) {
        const undiscoveredHybrids = HYBRID_CROPS.filter(
          (h) => !state.almanac[h.id]?.discovered
        );
        const barnBaseIds = BASE_CROPS.filter(
          (c) => getTotalHarvestedOfCrop(state.harvested, c.id) >= 1
        ).map((c) => c.id);

        if (undiscoveredHybrids.length > 0 && barnBaseIds.length >= 2) {
          // Look for a valid undiscovered pair the player holds in barn
          const readyTarget = undiscoveredHybrids.find(
            (h) =>
              h.parents &&
              barnBaseIds.includes(h.parents[0]) &&
              barnBaseIds.includes(h.parents[1])
          );

          // Casual player solves a riddle ~55% of the time on a given attempt, or after 2 fails uses silhouette
          const solveRoll =
            readyTarget && (state.breedFailCount >= 2 || Math.random() < 0.55);

          let pairToTry: [string, string] | null = null;
          if (solveRoll && readyTarget?.parents) {
            pairToTry = readyTarget.parents;
          } else {
            // Try an untried non-recipe pair from barn (simulating riddle guessing)
            outer: for (let a = 0; a < barnBaseIds.length; a++) {
              for (let b = a + 1; b < barnBaseIds.length; b++) {
                const cA = barnBaseIds[a];
                const cB = barnBaseIds[b];
                const key = getPairKey(cA, cB);
                if (state.triedPairs.includes(key)) continue;
                const rec = findHybridRecipe(cA, cB);
                if (rec && state.almanac[rec.id]?.discovered) continue;
                pairToTry = [cA, cB];
                break outer;
              }
            }
          }

          if (pairToTry) {
            const [cA, cB] = pairToTry;
            const afterA = consumeHarvestedCrop(state.harvested, cA, 1);
            const afterB = afterA ? consumeHarvestedCrop(afterA, cB, 1) : null;
            if (afterB) {
              state.harvested = afterB;
              const match = findHybridRecipe(cA, cB);
              if (match) {
                const isNew = !state.almanac[match.id]?.discovered;
                const bonusSeed = state.pets.marmalade.owned;
                const seedQty = bonusSeed ? 3 : 2;
                state.seeds[match.id] = (state.seeds[match.id] ?? 0) + seedQty;
                state.almanac[match.id] = {
                  ...state.almanac[match.id],
                  discovered: true,
                };
                if (isNew) state.breedFailCount = 0;
              } else {
                state.fertilizerCount += 1;
                state.breedFailCount += 1;
                const key = getPairKey(cA, cB);
                if (!state.triedPairs.includes(key)) {
                  state.triedPairs.push(key);
                }
              }
              // Casual pacing: 1 day cooldown after discovering a hybrid, retry next day on fail
              breedCooldown = match ? 1 : 0;
            }
          }
        }
      }

      // 5. Claim Almanac Milestones
      const discCount = getDiscoveredCount(state.almanac);
      for (const m of ALMANAC_MILESTONES) {
        if (
          discCount >= m.targetCount &&
          !state.claimedMilestones.includes(m.id)
        ) {
          state.claimedMilestones.push(m.id);
          state.coins += m.rewardCoins;
          state.todayStats.coinsEarned += m.rewardCoins;
          state.fertilizerCount += m.rewardFertilizer ?? 0;
          if (m.rewardMaxEnergy) {
            state.maxEnergy += m.rewardMaxEnergy;
            state.energy += m.rewardMaxEnergy;
          }
          if (m.rewardSeedId && m.rewardSeedCount) {
            state.seeds[m.rewardSeedId] =
              (state.seeds[m.rewardSeedId] ?? 0) + m.rewardSeedCount;
          }
          if (m.rewardSellBonus) {
            state.permanentSellBonus += m.rewardSellBonus;
          }
        }
      }

      // 6. Sell surplus harvested crops (keep 1 base crop for breeding + active orders,
      // and reserve 1 extra unit of crops still needed by 2+ undiscovered hybrids)
      const hybridNeedCounts: Record<string, number> = {};
      for (const h of HYBRID_CROPS) {
        if (!state.almanac[h.id]?.discovered && h.parents) {
          for (const pid of h.parents) {
            hybridNeedCounts[pid] = (hybridNeedCounts[pid] ?? 0) + 1;
          }
        }
      }
      const sellPlan = computeSellAllPlan(state, {
        keepOneForBreeding: true,
        keepForOrders: true,
      });
      if (sellPlan.totalEarned > 0) {
        // Re-check if player wants to hold 2 of heavily-needed base parents
        let adjustedEarned = sellPlan.totalEarned;
        const nextHarv = { ...sellPlan.nextHarvested };
        for (const [cid, needCnt] of Object.entries(hybridNeedCounts)) {
          if (needCnt >= 2) {
            const origNorm = state.harvested[cid]?.normal ?? 0;
            const afterNorm = nextHarv[cid]?.normal ?? 0;
            if (origNorm >= 2 && afterNorm < 2) {
              const crop = CROP_MAP[cid];
              if (crop) {
                nextHarv[cid] = { ...nextHarv[cid], normal: afterNorm + 1 };
                adjustedEarned -= getSellPrice(crop, 'normal', state);
              }
            }
          }
        }
        if (adjustedEarned > 0) {
          state.coins += adjustedEarned;
          state.todayStats.coinsEarned += adjustedEarned;
          state.harvested = nextHarv;
        }
      }

      // 7. Buy upgrades / land / pets / decorations in natural casual-greedy order
      const plotCount = getUnlockedPlots(state).length;
      const seedBuffer = Math.min(220, plotCount * 14);

      const tryBuyNextUpgrade = (): boolean => {
        // Priority 1: Zone 2 (first land expansion)
        if (state.unlockedZones === 1) {
          const z2 = LAND_ZONES.find((z) => z.zone === 2)!;
          if (state.coins >= z2.price + seedBuffer) {
            state.coins -= z2.price;
            state.unlockedZones = 2;
            return true;
          }
          return false;
        }

        // Priority 2: Tools Lv.2 & Zone 3 & White Fence / Flower Bed
        const priorityQueue: (() => boolean)[] = [
          () => {
            if (state.tools.water < 2) {
              const p = TOOL_UPGRADES.water[1].price;
              if (state.coins >= p + seedBuffer) {
                state.coins -= p;
                state.tools.water = 2;
                return true;
              }
            }
            return false;
          },
          () => {
            if (state.tools.basket < 2) {
              const p = TOOL_UPGRADES.basket[1].price;
              if (state.coins >= p + seedBuffer) {
                state.coins -= p;
                state.tools.basket = 2;
                return true;
              }
            }
            return false;
          },
          () => {
            if (state.unlockedZones === 2) {
              const z3 = LAND_ZONES.find((z) => z.zone === 3)!;
              if (state.coins >= z3.price + seedBuffer) {
                state.coins -= z3.price;
                state.unlockedZones = 3;
                return true;
              }
            }
            return false;
          },
          () => {
            if (state.tools.hoe < 2) {
              const p = TOOL_UPGRADES.hoe[1].price;
              if (state.coins >= p + seedBuffer) {
                state.coins -= p;
                state.tools.hoe = 2;
                return true;
              }
            }
            return false;
          },
          () => {
            if (!state.pets.pangpond.owned) {
              const p = PETS.find((x) => x.id === 'pangpond')!.price;
              if (state.coins >= p + seedBuffer) {
                state.coins -= p;
                state.pets.pangpond.owned = true;
                state.pets.pangpond.affection = 1;
                return true;
              }
            }
            return false;
          },
          () => {
            if (state.unlockedZones === 3) {
              const z4 = LAND_ZONES.find((z) => z.zone === 4)!;
              if (state.coins >= z4.price + seedBuffer) {
                state.coins -= z4.price;
                state.unlockedZones = 4;
                return true;
              }
            }
            return false;
          },
          () => {
            if (!state.pets.marmalade.owned) {
              const p = PETS.find((x) => x.id === 'marmalade')!.price;
              if (state.coins >= p + seedBuffer) {
                state.coins -= p;
                state.pets.marmalade.owned = true;
                state.pets.marmalade.affection = 1;
                return true;
              }
            }
            return false;
          },
          () => {
            for (const tk of ['water', 'basket', 'hoe'] as (keyof ToolLevels)[]) {
              if (state.tools[tk] === 2) {
                const p = TOOL_UPGRADES[tk][2].price;
                if (state.coins >= p + seedBuffer) {
                  state.coins -= p;
                  state.tools[tk] = 3;
                  return true;
                }
              }
            }
            return false;
          },
          () => {
            for (const dec of DECORATIONS) {
              if (!state.ownedDecors.includes(dec.id)) {
                if (state.coins >= dec.price + seedBuffer) {
                  state.coins -= dec.price;
                  state.ownedDecors.push(dec.id);
                  state.placedDecors.push(dec.id);
                  if (dec.id === 'flower_bed') {
                    state.maxEnergy += GAME_ECONOMY.flowerBedMaxEnergy;
                    state.energy += GAME_ECONOMY.flowerBedMaxEnergy;
                  }
                  return true;
                }
              }
            }
            return false;
          },
        ];

        for (const step of priorityQueue) {
          if (step()) return true;
        }
        return false;
      };

      // Allow at most 2 shop milestone purchases per day
      if (tryBuyNextUpgrade()) tryBuyNextUpgrade();

      // 8. Till untilled unlocked plots (using Hoe AoE & energy cost)
      const hoeCost = state.tools.hoe === 3 ? 2 : 1;
      for (const plot of getUnlockedPlots(state)) {
        if (plot.tilled) continue;
        if (state.energy < hoeCost) break;
        const indices = getAffectedIndices(
          plot.index,
          state.tools.hoe,
          state.plots,
          state.unlockedZones
        );
        const untilled = indices.filter((i) => !state.plots[i].tilled);
        if (untilled.length === 0) continue;
        untilled.forEach((i) => {
          state.plots[i] = {
            ...state.plots[i],
            tilled: true,
            watered: state.weather === 'RAINY',
          };
        });
        state.energy -= hoeCost;
      }

      // 9. Plant seeds on empty tilled plots
      const emptyTilled = getUnlockedPlots(state).filter(
        (p) => p.tilled && !p.cropId
      );
      const daysLeftInSeason = DAYS_PER_SEASON - state.dayOfSeason + 1;

      // Determine which base crops are missing from almanac or needed for undiscovered hybrids
      const neededBaseIds = new Set<string>();
      for (const b of BASE_CROPS) {
        if (!state.almanac[b.id]?.discovered) neededBaseIds.add(b.id);
      }
      for (const h of HYBRID_CROPS) {
        if (!state.almanac[h.id]?.discovered && h.parents) {
          for (const pid of h.parents) {
            if (getTotalHarvestedOfCrop(state.harvested, pid) < 1) {
              neededBaseIds.add(pid);
            }
          }
        }
      }

      // Pick best economic crop for current season (and discovered hybrids)
      const seasonalCandidates = [
        ...BASE_CROPS.filter((c) => isCropInSeason(c, state.season)),
        ...HYBRID_CROPS.filter((c) => state.almanac[c.id]?.discovered),
      ].sort((a, b) => {
        const profitA =
          (getSellPrice(a, 'normal', state) - getSeedPrice(a, state.season, 1)) /
          a.growDays;
        const profitB =
          (getSellPrice(b, 'normal', state) - getSeedPrice(b, state.season, 1)) /
          b.growDays;
        return profitB - profitA;
      });

      const plantedNeededThisDay = new Set<string>();
      for (const plot of emptyTilled) {
        // First use owned hybrid seeds or seasonal seeds in bag
        let chosenId: string | null = null;
        const ownedHybrid = HYBRID_CROPS.find((h) => (state.seeds[h.id] ?? 0) > 0);
        if (ownedHybrid) {
          chosenId = ownedHybrid.id;
        } else {
          const ownedSeasonal = BASE_CROPS.find(
            (b) =>
              (state.seeds[b.id] ?? 0) > 0 && isCropInSeason(b, state.season)
          );
          if (ownedSeasonal) {
            chosenId = ownedSeasonal.id;
          }
        }

        // If no seed in bag, buy a smart seed:
        if (!chosenId) {
          // Plant needed base crops for almanac & undiscovered hybrids (in-season first; off-season after Day 12)
          let needPick = BASE_CROPS.find(
            (b) =>
              neededBaseIds.has(b.id) &&
              isCropInSeason(b, state.season) &&
              !plantedNeededThisDay.has(b.id) &&
              state.plots.filter((p) => p.cropId === b.id).length < 2
          );
          if (!needPick && state.day >= 12 && state.unlockedZones >= 2) {
            needPick = BASE_CROPS.find(
              (b) =>
                neededBaseIds.has(b.id) &&
                !plantedNeededThisDay.has(b.id) &&
                state.plots.filter((p) => p.cropId === b.id).length < 2 &&
                state.coins >= getSeedPrice(b, state.season, 1) + 90
            );
          }

          let buyCrop = needPick ?? null;
          if (!buyCrop) {
            // Pick best profit/day crop that fits nicely (or fallback to best affordable)
            buyCrop =
              seasonalCandidates.find(
                (c) =>
                  c.growDays <= Math.max(daysLeftInSeason, 3) &&
                  state.coins >= getSeedPrice(c, state.season, 1)
              ) ??
              seasonalCandidates.find(
                (c) => state.coins >= getSeedPrice(c, state.season, 1)
              ) ??
              null;
          }

          if (buyCrop) {
            const unitCost = getSeedPrice(buyCrop, state.season, 1);
            if (state.coins >= unitCost) {
              state.coins -= unitCost;
              state.seeds[buyCrop.id] = (state.seeds[buyCrop.id] ?? 0) + 1;
              chosenId = buyCrop.id;
              if (needPick && buyCrop.id === needPick.id) {
                plantedNeededThisDay.add(buyCrop.id);
              }
            }
          }
        }

        if (!chosenId) break;
        const cropDef = CROP_MAP[chosenId];
        const inSeason = isCropInSeason(cropDef, state.season);
        state.seeds[chosenId] = (state.seeds[chosenId] ?? 1) - 1;
        state.plots[plot.index] = {
          ...state.plots[plot.index],
          cropId: chosenId,
          growthDays: 0,
          seasonPenalty: inSeason ? 0 : 1,
          quality: 'normal',
        };
      }

      // 10. Apply free/owned fertilizer to highest-value growing crops
      if (state.fertilizerCount > 0) {
        const unfert = getUnlockedPlots(state)
          .filter((p) => p.cropId && !p.fertilized)
          .sort((a, b) => {
            const ca = CROP_MAP[a.cropId!]?.sellPrice ?? 0;
            const cb = CROP_MAP[b.cropId!]?.sellPrice ?? 0;
            return cb - ca;
          });
        for (const p of unfert) {
          if (state.fertilizerCount <= 0) break;
          state.plots[p.index] = { ...state.plots[p.index], fertilized: true };
          state.fertilizerCount -= 1;
        }
      }

      // 11. Water dry planted plots (respecting AoE & Lv.3 every-3rd-free energy rule)
      if (state.weather !== 'RAINY') {
        for (const plot of getUnlockedPlots(state)) {
          if (!plot.tilled || !plot.cropId || plot.watered) continue;
          const isLv3 = state.tools.water === 3;
          const nextUses = isLv3 ? state.waterLv3Uses + 1 : state.waterLv3Uses;
          const isFree = isLv3 && nextUses % 3 === 0;
          const cost = isFree ? 0 : 1;
          if (state.energy < cost) break;

          const indices = getAffectedIndices(
            plot.index,
            state.tools.water,
            state.plots,
            state.unlockedZones
          );
          const dryTilled = indices.filter(
            (i) => state.plots[i].tilled && !state.plots[i].watered
          );
          if (dryTilled.length === 0) continue;
          dryTilled.forEach((i) => {
            state.plots[i] = { ...state.plots[i], watered: true };
          });
          state.energy -= cost;
          state.waterLv3Uses = nextUses;
        }
      }

      // Record milestone days
      const discoveredHybrids = HYBRID_CROPS.filter(
        (h) => state.almanac[h.id]?.discovered
      ).length;
      const totalDiscovered = getDiscoveredCount(state.almanac);

      if (metrics.firstLandDay === null && state.unlockedZones >= 2) {
        metrics.firstLandDay = state.day;
      }
      if (metrics.allLandDay === null && state.unlockedZones >= 4) {
        metrics.allLandDay = state.day;
      }
      if (
        metrics.allToolsLv2Day === null &&
        state.tools.hoe >= 2 &&
        state.tools.water >= 2 &&
        state.tools.basket >= 2
      ) {
        metrics.allToolsLv2Day = state.day;
      }
      if (metrics.firstHybridDay === null && discoveredHybrids >= 1) {
        metrics.firstHybridDay = state.day;
      }
      if (metrics.allHybridsDay === null && discoveredHybrids >= HYBRID_CROPS.length) {
        metrics.allHybridsDay = state.day;
      }
      if (metrics.allShopBoughtDay === null && getAllShopBought(state)) {
        metrics.allShopBoughtDay = state.day;
      }
      if (
        metrics.fullCompletionDay === null &&
        totalDiscovered >= CROPS.length &&
        getAllShopBought(state)
      ) {
        metrics.fullCompletionDay = state.day;
      }

      // 12. Sleep -> advance to next day via real engine
      state = advanceToNextDay(state);
      state.screen = 'PLAYING';
      state.lastDaySummary = null;
    }

    metrics.finalCoins = state.coins;
    metrics.finalDiscovered = getDiscoveredCount(state.almanac);
    metrics.finalHybrids = HYBRID_CROPS.filter(
      (h) => state.almanac[h.id]?.discovered
    ).length;
    metrics.ordersDone = state.ordersCompletedTotal;
    return metrics;
  } finally {
    Math.random = origRandom;
  }
}

function summarizeDays(values: (number | null)[]): string {
  const reached = values.filter((v): v is number => v !== null).sort((a, b) => a - b);
  if (reached.length === 0) return `ยังไม่ถึงภายใน ${MAX_DAYS} วัน (0/${values.length})`;
  const avg = reached.reduce((s, v) => s + v, 0) / reached.length;
  const med = reached[Math.floor(reached.length / 2)];
  return `วัน ${avg.toFixed(1)} (ค่ากลาง ${med}, ถึงเป้า ${reached.length}/${values.length} รอบ)`;
}

function printReport() {
  console.log('=== LUNA GARDEN BALANCE SIMULATION (60 days x 20 seeds) ===\n');

  // 1. Crop economics summary
  console.log('--- 1. Base Crop Economics (In-Season vs Off-Season) ---');
  console.log(
    'ID'.padEnd(14),
    'Days'.padStart(4),
    'Seed'.padStart(5),
    'Sell'.padStart(5),
    'Profit/Day(In)'.padStart(15),
    'Profit/Day(Off)'.padStart(16)
  );
  for (const c of BASE_CROPS) {
    const inSell = Math.round(c.sellPrice * 1.1);
    const inProfit = (inSell - c.seedPrice) / c.growDays;
    const baseProfit = (c.sellPrice - c.seedPrice) / c.growDays;
    const offSeed = Math.ceil(c.seedPrice * 1.35);
    const offProfit = (c.sellPrice - offSeed) / (c.growDays + 1);
    console.log(
      c.id.padEnd(14),
      String(c.growDays).padStart(4),
      String(c.seedPrice).padStart(5),
      String(c.sellPrice).padStart(5),
      `${baseProfit.toFixed(1)} (ฤดู ${inProfit.toFixed(1)})`.padStart(15),
      offProfit.toFixed(1).padStart(16)
    );
  }

  console.log('\n--- 2. Hybrid Crop Economics ---');
  for (const h of HYBRID_CROPS) {
    const pDay = (h.sellPrice - h.seedPrice) / h.growDays;
    console.log(
      h.id.padEnd(18),
      `days=${h.growDays}`,
      `seed=${String(h.seedPrice).padStart(3)}`,
      `sell=${String(h.sellPrice).padStart(3)}`,
      `profit/day=${pDay.toFixed(1)}`
    );
  }

  // 2. Total economy cost & max sell multiplier check
  const totalLand = LAND_ZONES.reduce((s, z) => s + z.price, 0);
  const totalTools = (['hoe', 'water', 'basket'] as const).reduce(
    (s, k) => s + TOOL_UPGRADES[k].reduce((t, tier) => t + tier.price, 0),
    0
  );
  const totalPets = PETS.reduce((s, p) => s + p.price, 0);
  const totalDecor = DECORATIONS.reduce((s, d) => s + d.price, 0);
  const totalSink = totalLand + totalTools + totalPets + totalDecor;

  const maxState = createNewGameState();
  maxState.tools.basket = 3;
  maxState.placedDecors = ['rose_arch'];
  maxState.pets.pangpond.owned = true;
  maxState.permanentSellBonus = 0.15;
  maxState.season = 'SPRING';
  const testCrop = CROP_MAP['strawberry'];
  const maxMult = getSellPrice(testCrop, 'golden', maxState) / testCrop.sellPrice;

  console.log(
    `\n--- 3. Shop Cost Ceiling & Sell Multiplier ---\n` +
      `Land=${totalLand}, Tools=${totalTools}, Pets=${totalPets}, Decor=${totalDecor} => TOTAL=${totalSink} coins\n` +
      `Max Golden In-Season Sell Multiplier = x${maxMult.toFixed(2)} (target <= x2.20)\n`
  );

  // 3. Run simulations
  const runs: SimMetrics[] = [];
  for (let s = 1; s <= RUN_SEEDS; s++) {
    runs.push(simulateRun(1000 + s * 37));
  }

  console.log('--- 4. Progression Milestones vs Phase D-2 Targets ---');
  const rows: { label: string; target: string; values: (number | null)[] }[] = [
    { label: 'ซื้อโซนที่ดินแรก (Zone 2)', target: 'วัน 3–5', values: runs.map((r) => r.firstLandDay) },
    { label: 'ที่ดินครบ 24 แปลง (Zone 4)', target: 'วัน 12–16', values: runs.map((r) => r.allLandDay) },
    { label: 'อัปเกรดเครื่องมือ Lv.2 ครบ 3 ชิ้น', target: 'วัน 12–18', values: runs.map((r) => r.allToolsLv2Day) },
    { label: 'ค้นพบลูกผสมแรก', target: 'วัน 5–9', values: runs.map((r) => r.firstHybridDay) },
    { label: 'ลูกผสมครบ 12 ชนิด', target: 'วัน 28–38', values: runs.map((r) => r.allHybridsDay) },
    { label: '(เสริม) ซื้อของในร้านครบทุกชิ้น', target: 'อ้างอิง', values: runs.map((r) => r.allShopBoughtDay) },
    { label: 'ซื้อทุกอย่าง + สมุดภาพครบ 100%', target: 'วัน 35–45', values: runs.map((r) => r.fullCompletionDay) },
  ];

  for (const row of rows) {
    console.log(
      `${row.label.padEnd(36)} | เป้า: ${row.target.padEnd(10)} | ผล: ${summarizeDays(row.values)}`
    );
  }

  const avgOrders = runs.reduce((s, r) => s + r.ordersDone, 0) / runs.length;
  const avgCoins = runs.reduce((s, r) => s + r.finalCoins, 0) / runs.length;
  const avgDisc = runs.reduce((s, r) => s + r.finalDiscovered, 0) / runs.length;
  console.log(
    `\nEnd of Day ${MAX_DAYS} avg: discovered=${avgDisc.toFixed(1)}/22, orders=${avgOrders.toFixed(1)}, coins=${Math.round(avgCoins)}`
  );
}

printReport();
