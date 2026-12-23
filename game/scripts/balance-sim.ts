import {saleCredit,nurseryChoice,clubAction,themes,fee,batch,expressFee} from '../src/game/gardenClub';
// Phase N. Default: original 20 x 60 reference. --study: paired economic scenarios.
import {commitLayout,anchors,position} from '../src/game/layout';
import {trade,visiting} from '../src/game/market';
import {originalIds, DECORATIONS as catalog} from '../src/game/data';
import {petSkill, restoreRewards, refresh, gifts, recordRewards, reward, PetId} from '../src/game/rewards';
import {jobAction, jobIds, progress, current, reserved} from '../src/game/lessons';
import {socialize, favorites, credit, ids, hearts, schedule, route, center} from '../src/game/village';
type Style='legacy'|'guide'|'sales'|'album'|'social';
type Options={style:Style,days:number,interval:number,skills:boolean,express?:boolean,pureSale?:boolean,sniff?:boolean,nursery?:boolean,festival?:boolean,skip?:PetId,market?:boolean,questOnly?:boolean,prices?:number[]};
const legacy:Options={style:'legacy',days:60,interval:0,skills:false,prices:[220,520,850]};

function circuit(){
 let p=center,length=0;
 for(const q of [...ids.map(id=>schedule(id,'MORNING').end),center]){
   const path=route(p,q);
   if(!path.length)throw Error('Unreachable stop '+JSON.stringify(q));
   length+=path.length/2;
   p=q;
 }
 return length;
}
import {
  ALMANAC_MILESTONES,
  BASE_CROPS,
  CROP_MAP,
  CROPS,
  DAYS_PER_SEASON,
  CLASSIC_DECORS as DECORATIONS,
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
  milestoneCount,getDiscoveredCount,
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

const classicHybrids=HYBRID_CROPS.filter(h=>originalIds.has(h.id));
interface SimMetrics {
  classicDay:number|null; recipesDay:number|null; albumDay:number|null;
  expressUsed:number;packets:number;commissions:number;festivalCost:number;marketSpent:number; giftCoins:number; giftSeeds:number; giftFert:number; stamps:number; cosmetics:number;
  mochi:number; pangpond:number; marmalade:number; purchases:number; dry:number; gross:number;
  hearts:Record<string,number[]>; jobs:Record<string,number>; jobCoins:number;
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

function simulateRun(seed: number, opt:Options=legacy): SimMetrics {
  const origRandom = Math.random;
  const origNow=Date.now;
  let tick=21000*86400000;
  Date.now=()=>tick++;
  // Legacy hybrid seeds cost the catalogue base price in all seasons.
  const unit=(crop:typeof CROPS[number],season:GameState['season'])=>
    opt.prices&&crop.isHybrid?crop.seedPrice:getSeedPrice(crop,season);
  Math.random = makeSeededRandom(seed);

  try {
    const {style,interval,days,skills}=opt;
    const guided=style==='guide'||style==='social',social=style==='social',old=style==='legacy';
    const zones=LAND_ZONES.map((z,i)=>({...z,price:opt.prices?.[i]??z.price}));
    let state = createNewGameState();
    state.screen = 'PLAYING';
    state.lesson.status = 'skipped';

    state.rewards=restoreRewards(undefined,21000+seed%14);
    const metrics: SimMetrics = {
      expressUsed:0,packets:0,commissions:0,festivalCost:0,marketSpent:0,classicDay:null,recipesDay:null,albumDay:null,giftCoins:0,giftSeeds:0,giftFert:0,stamps:0,cosmetics:0,
      mochi:0,pangpond:0,marmalade:0,purchases:0,dry:0,gross:0,hearts:{},jobs:{},jobCoins:0,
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

    for (let dayLoop = 1; dayLoop <= days; dayLoop++) {
      const day=state.day;
      if(interval)state=refresh(state,21000+seed%14+Math.floor((day-1)/interval));
      function claim(){
        if(!interval)return;
        for(const entry of gifts(state)){
          if(!entry.ready||state.rewards.claimed.includes(entry.id))continue;
          const next=reward(state,entry.id,'claim',state.rewards.date);
          metrics.giftCoins+=next.coins-state.coins;
          metrics.giftFert+=next.fertilizerCount-state.fertilizerCount;
          metrics.stamps+=next.rewards.stamps-state.rewards.stamps;
          metrics.giftSeeds+=next.seeds!==state.seeds?2:0;
          state=next;
        }
      }
      claim();
      if(social&&metrics.firstHybridDay){
        state.locationId='plaza';
        for(const id of jobIds)state=jobAction(state,id,'accept',day);
        state=jobAction(state,'basket','find',current(state,'basket')?.start??0);
      }
      function snapshot(){
        return {...state,plots:[...state.plots],todayStats:{...state.todayStats},
          pets:{mochi:{...state.pets.mochi},pangpond:{...state.pets.pangpond},marmalade:{...state.pets.marmalade}}};
      }
      let prev=snapshot();
      function pet(petId:PetId){
      const lanternBonus = state.placedDecors.includes('garden_lantern')
        ? GAME_ECONOMY.lanternPetEnergyBonus
        : 0;

        if (!state.pets[petId].owned || state.pets[petId].pettedToday) return;
        if(skills&&opt.skip!==petId){
          const assist=petSkill(state,petId);
          metrics[petId]+=assist.n;
          state.plots=assist.plots;
          if(opt.sniff&&assist.packet){
            const {id,qty}=assist.packet;
            state.seeds[id]=qty;
            metrics.packets+=qty;
          }
        }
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
      }

      if(old){pet('mochi');pet('pangpond');pet('marmalade')}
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

      if(social&&metrics.firstHybridDay){
        state=progress(prev,state);
        for(const id of ids){
          state=recordRewards(state,socialize(state,id));
          const crop=favorites[id];
          if(state.harvested[crop]?.normal>reserved(state,crop)+1)
            state=recordRewards(state,socialize(state,id,{crop,quality:'normal'}));
        }
        for(const id of jobIds){
          const next=jobAction(state,id,'deliver',current(state,id)?.start??0);
          if(next.coins>state.coins){
            metrics.jobs[id]=(metrics.jobs[id]??0)+1;
            metrics.jobCoins+=next.coins-state.coins;
          }
          state=next;
        }
        state.locationId='garden';
      }
      // 3. Deliver fulfillable customer orders
      const hasFence = state.placedDecors.includes('white_fence');
      for (let i = 0; i < state.orders.length; i++) {
        const ord = state.orders[i];
        if(guided&&!metrics.firstHybridDay&&ord.items.some(i=>['carrot','strawberry','radish'].includes(i.cropId)))continue;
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
        state.bonds=credit(state.bonds,ord);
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

      // Strategy frequency is a player assumption, never an engine cooldown.
      if (breedCooldown > 0) breedCooldown--;
      if (!opt.pureSale && (guided || state.day >= 4) && breedCooldown === 0) {
        const undiscoveredHybrids = HYBRID_CROPS.filter(
          (h) => !state.almanac[h.id]?.discovered&&(!opt.nursery||
            (!state.seeds[h.id]&&!state.plots.some(p=>p.cropId===h.id)))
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

          // Casual player solves a riddle ~55% of the time on a given attempt, or remembers a valid pair after two misses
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

          if(guided&&!metrics.firstHybridDay)pairToTry=['carrot','strawberry'];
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
                state.hybridDiscoveryBanner={cropId:match.id,isNew,bonusSeed,fertilizerBonus:false,totalSeeds:seedQty};
                if (isNew) state.breedFailCount = 0;
              } else {
                state.fertilizerCount += 1;
                state.breedFailCount += 1;
                const key = getPairKey(cA, cB);
                if (!state.triedPairs.includes(key)) {
                  state.triedPairs.push(key);
                }
              }
              // Decrement at start of each subsequent day.
              breedCooldown = old ? (match?1:0) : style==='sales'?3:style==='album'?1:2;
            }
          }
        }
      }

      // 5. Claim Almanac Milestones
      for (const m of ALMANAC_MILESTONES) {
        if (
          milestoneCount(state.almanac,m.targetCount) >= m.targetCount &&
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
        keepOneForBreeding: !opt.pureSale&&!(guided&&day<=2),
        trainingPair:guided&&day<=2,
        keepForOrders: style!=='sales'&&!(guided&&day<=2),
      });
      if ((!guided||day>1)&&sellPlan.totalEarned > 0) {
        // Re-check if player wants to hold 2 of heavily-needed base parents
        let adjustedEarned = sellPlan.totalEarned;
        let sold=sellPlan.soldCount;
        const nextHarv = { ...sellPlan.nextHarvested };
        for (const [cid, needCnt] of Object.entries(hybridNeedCounts)) {
          if (needCnt >= 2 && style!=='sales') {
            const origNorm = state.harvested[cid]?.normal ?? 0;
            const afterNorm = nextHarv[cid]?.normal ?? 0;
            if (origNorm >= 2 && afterNorm < 2) {
              const crop = CROP_MAP[cid];
              if (crop) {
                nextHarv[cid] = { ...nextHarv[cid], normal: afterNorm + 1 };
                sold--;
                adjustedEarned -= getSellPrice(crop, 'normal', state);
              }
            }
          }
        }
        if (adjustedEarned > 0) {
          state.rewards=saleCredit(state,sold);
          state.coins += adjustedEarned;
          state.todayStats.coinsEarned += adjustedEarned;
          state.harvested = nextHarv;
        }
      }

      if(interval)state=recordRewards(prev,state);
      prev=snapshot();

      // 7. Buy upgrades / land / pets / decorations in natural casual-greedy order
      const plotCount = getUnlockedPlots(state).length;
      const seedBuffer = Math.min(220, plotCount * 14);

      const tryBuyNextUpgrade = (): boolean => {
        // Priority 1: Zone 2 (first land expansion)
        if (state.unlockedZones === 1) {
          const z2 = zones.find((z) => z.zone === 2)!;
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
              const z3 = zones.find((z) => z.zone === 3)!;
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
              const z4 = zones.find((z) => z.zone === 4)!;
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
                  if(old){
                    state.coins-=dec.price;
                    state.ownedDecors.push(dec.id);
                    state.placedDecors.push(dec.id);
                    if(dec.id==='flower_bed'){
                      state.maxEnergy+=GAME_ECONOMY.flowerBedMaxEnergy;
                      state.energy+=GAME_ECONOMY.flowerBedMaxEnergy;
                    }
                  }else{
                    if(opt.questOnly&&dec.id==='rose_arch'&&!state.rewards.rose)continue;
                    const bought=reward(state,dec.id,'buy',state.rewards.date);
                    if(bought===state)continue;
                    const [x,z]=anchors[DECORATIONS.indexOf(dec)];
                    state=commitLayout(bought,[...bought.placements,position(dec.id,x,z)]);
                    if(!state.placedDecors.includes(dec.id))throw Error('Invalid placement '+dec.id);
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
      for(let attempt=0;attempt<2&&tryBuyNextUpgrade();attempt++)metrics.purchases++;

      if(!old)pet('pangpond');
      // Keep working capital. Nursery users start once all plots are available.
      if(state.unlockedZones===4){
        if(opt.nursery&&state.coins>=fee+2500){
          const target=nurseryChoice(state);
          if(target){
            const fast=opt.express&&state.rewards.club.sold<batch&&state.coins>=expressFee+2500;
            const next=clubAction(state,target.id,fast?'express':'nursery');
            if(fast&&next!==state)metrics.expressUsed++;
            if(next!==state)metrics.commissions++;
            state=next;
          }
        }
        if(opt.festival&&getAllShopBought(state)){
          const next=themes.find(t=>!state.rewards.club.owned.includes(t.id));
          if(next&&state.coins>=next.price+5000){
            const bought=clubAction(state,next.id,'festival');
            metrics.festivalCost+=state.coins-bought.coins;
            state=bought;
          }
        }
      }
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
          (getSellPrice(a, 'normal', state) - unit(a, state.season)) /
          a.growDays;
        const profitB =
          (getSellPrice(b, 'normal', state) - unit(b, state.season)) /
          b.growDays;
        return profitB - profitA;
      });

      if(opt.market&&visiting(day)&&emptyTilled.length>=3){
        const next=trade(state,'travel',day);
        if(next.coins>=seedBuffer){
          metrics.marketSpent+=state.coins-next.coins;
          state=next;
        }
      }
      const plantedNeededThisDay = new Set<string>();
      for (const plot of emptyTilled) {
        // First use owned hybrid seeds or seasonal seeds in bag
        let chosenId: string | null = null;
        const ownedHybrid = HYBRID_CROPS.find((h) => (state.seeds[h.id] ?? 0) > 0);
        if(guided&&day===1&&plot===emptyTilled[0])chosenId='strawberry';
        else if (ownedHybrid) {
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

        if(!old&&!chosenId)chosenId=BASE_CROPS.find(c=>state.seeds[c.id]>0)?.id??null;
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
                state.coins >= unit(b, state.season) + 90
            );
          }

          let buyCrop = needPick ?? null;
          if (!buyCrop) {
            // Pick best profit/day crop that fits nicely (or fallback to best affordable)
            buyCrop =
              seasonalCandidates.find(
                (c) =>
                  c.growDays <= Math.max(daysLeftInSeason, 3) &&
                  state.coins >= unit(c, state.season)
              ) ??
              seasonalCandidates.find(
                (c) => state.coins >= unit(c, state.season)
              ) ??
              null;
          }

          if (buyCrop) {
            const unitCost = unit(buyCrop, state.season);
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

      if(!old){
        pet('mochi');pet('marmalade');
        if(interval)state=recordRewards(prev,state);
        prev=snapshot();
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

      if(interval){
        state=recordRewards(prev,state);
        claim();
        for(const d of catalog){
          if(!d.collection||!d.price||state.ownedDecors.includes(d.id))continue;
          const next=reward(state,d.id,'stamp',state.rewards.date);
          if(next!==state){metrics.cosmetics++;state=next;break}
        }
      }
      for(const id of ids){
        const track=metrics.hearts[id]??=[];
        while(track.length<hearts(state.bonds[id].score))track.push(day);
      }
      metrics.gross+=state.todayStats.coinsEarned;
      if(!state.todayStats.coinsEarned&&!state.plots.some(p=>p.cropId)&&!Object.values(state.seeds).some(Boolean)
        &&!CROPS.some(c=>getTotalHarvestedOfCrop(state.harvested,c.id)>0||(!c.isHybrid&&getSeedPrice(c,state.season)<=state.coins)))metrics.dry++;
      if(classicHybrids.every(c=>state.almanac[c.id].discovered))metrics.recipesDay??=day;
      if([...originalIds].every(id=>state.almanac[id].discovered)&&getAllShopBought(state))metrics.classicDay??=day;
      if(getDiscoveredCount(state.almanac)===CROPS.length)metrics.albumDay??=day;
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
      if(!old&&day===days)break;
      const cash=state.coins;
      state = advanceToNextDay(state);
      metrics.gross+=state.coins-cash;
      state.screen = 'PLAYING';
      state.lastDaySummary = null;
    }

    metrics.gross+=metrics.giftCoins;
    metrics.finalCoins = state.coins;
    metrics.finalDiscovered = getDiscoveredCount(state.almanac);
    metrics.finalHybrids = HYBRID_CROPS.filter(
      (h) => state.almanac[h.id]?.discovered
    ).length;
    metrics.ordersDone = state.ordersCompletedTotal;
    return metrics;
  } finally {
    Date.now=origNow;
    Math.random = origRandom;
  }
}

import { summarizeDays } from './progress';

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
    const price=getSeedPrice(h,'SPRING');
    const pDay = (h.sellPrice - price) / h.growDays;
    console.log(
      h.id.padEnd(18),
      `days=${h.growDays}`,
      `seed=${String(price).padStart(3)}`,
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

  console.log('--- 4. Legacy strategy and prices (20 × 60), catalogue above at current prices ---');
  const rows: { label: string; target: string; values: (number | null)[] }[] = [
    { label: 'ซื้อโซนที่ดินแรก (Zone 2)', target: 'วัน 3–5', values: runs.map((r) => r.firstLandDay) },
    { label: 'ที่ดินครบ 24 แปลง (Zone 4)', target: 'วัน 12–16', values: runs.map((r) => r.allLandDay) },
    { label: 'อัปเกรดเครื่องมือ Lv.2 ครบ 3 ชิ้น', target: 'วัน 12–18', values: runs.map((r) => r.allToolsLv2Day) },
    { label: 'ค้นพบลูกผสมแรก', target: 'วัน 5–9', values: runs.map((r) => r.firstHybridDay) },
    { label: 'ลูกผสมเดิม 12 ชนิด', target: 'วัน 28–38', values: runs.map((r) => r.recipesDay) },
    { label: 'จบชุดเดิม', target: 'วัน 35–45', values: runs.map((r) => r.classicDay) },
    { label: 'สมุดภาพครบ 40', target: 'วัน 50–70', values: runs.map((r) => r.albumDay) },
    { label: '(เสริม) ซื้อของชุดเดิมครบทุกชิ้น', target: 'อ้างอิง', values: runs.map((r) => r.allShopBoughtDay) },
    { label: 'ซื้อชุดเดิม + สมุดภาพครบ 100%', target: 'อ้างอิง', values: runs.map((r) => r.fullCompletionDay) },
  ];

  for (const row of rows) {
    console.log(
      `${row.label.padEnd(36)} | เป้า: ${row.target.padEnd(10)} | ผล: ${summarizeDays(row.values, row.target.match(/[0-9]+/g)?.map(Number))}`
    );
  }

  const avgOrders = runs.reduce((s, r) => s + r.ordersDone, 0) / runs.length;
  const avgCoins = runs.reduce((s, r) => s + r.finalCoins, 0) / runs.length;
  const avgDisc = runs.reduce((s, r) => s + r.finalDiscovered, 0) / runs.length;
  console.log(
    `\nEnd of Day ${MAX_DAYS} avg: discovered=${avgDisc.toFixed(1)}/${CROPS.length}, orders=${avgOrders.toFixed(1)}, coins=${Math.round(avgCoins)}`
  );
}

const fields=['firstLandDay','allLandDay','allToolsLv2Day','firstHybridDay','recipesDay','classicDay','albumDay','finalCoins','finalDiscovered','finalHybrids','ordersDone','purchases','dry','gross','giftCoins','giftSeeds','giftFert','stamps','cosmetics','mochi','pangpond','marmalade','jobCoins','marketSpent'] as const;
function stats(a:(number|null)[]){
 const v=a.filter((x):x is number=>x!=null).sort((a,b)=>a-b),n=v.length;
 return n?[(v[Math.floor((n-1)/2)]+v[Math.floor(n/2)])/2,v[Math.ceil(n*.9)-1],n]:['–','–',0];
}
function study(){
 const n=Number(process.argv[3]||100);
 console.log('scenario',...fields);
 const base:Options={style:'guide',days:90,interval:3,skills:true};
 const before=[220,520,850];
 const cases:Record<string,Options>={legacy,zone3:{...base,prices:[220,420,850]},land:{...base,prices:LAND_ZONES.map(z=>z.price)},none:{...base,interval:0,skills:false},pets:{...base,interval:0},daily:{...base,interval:1}};
 cases.arch={...base,prices:before};
 cases.travel={...base,market:true};
 for(const skip of ['mochi','pangpond','marmalade'] as const)cases['without-'+skip]={...base,skip};
 for(const style of ['guide','sales','album','social'] as const){
   cases[style+'-M']={...base,style,prices:before,questOnly:true};
   cases[style]={...base,style};
 }
 console.log('morning circuit',circuit());
 for(const [name,o] of Object.entries(cases)){
   const runs=Array.from({length:name==='legacy'?20:n},(_,i)=>simulateRun(1000+(i+1)*37,o));
   const ranges=[[3,5],[12,16],[12,18],[5,9],[28,38],[35,45],[50,70]];
   console.log('maxDry',name,Math.max(...runs.map(r=>r.dry)));
   console.log('within',name,...ranges.map(([lo,hi],i)=>runs.filter(r=>{const d=r[fields[i]];return d!==null&&d>=lo&&d<=hi}).length));
   console.log(name,fields.map(k=>stats(runs.map(r=>r[k])).join('/')).join(' '));
   if(name==='social'||name==='guide')for(const id of ids)console.log(id,...Array.from({length:5},(_,i)=>stats(runs.map(r=>r.hearts[id][i]??null)).join('/')));
   if(name==='social')console.log(jobIds.map(id=>id+' '+stats(runs.map(r=>r.jobs[id]??0)).join('/')).join(' '));
 }
}
function followUp(){
  console.log('style variant land tools classic album balance crops packets commissions themes express maxDry');
  for(const style of ['guide','sales','album','social'] as const){
    for(const variant of ['N','dog','club','festival',...(style==='sales'?['pure90','pure180','pureFast']:[])]){
      const runs=Array.from({length:100},(_,i)=>simulateRun(1000+(i+1)*37,{
        style,days:variant==='pure180'?180:90,interval:3,skills:true,sniff:variant!=='N',pureSale:variant.startsWith('pure'),express:variant==='pureFast',
        nursery:variant.startsWith('pure')||variant==='club'||variant==='festival',festival:variant==='festival'
      }));
      const columns=['allLandDay','allToolsLv2Day','classicDay','albumDay','finalCoins','finalDiscovered','packets','commissions','festivalCost','expressUsed'] as const;
      console.log(style,variant,...columns.map(k=>stats(runs.map(r=>r[k])).join('/')),Math.max(...runs.map(r=>r.dry)));
    }
  }
}
if(process.argv[2]==='--follow-up')followUp();
else if(process.argv[2]==='--study')study();else printReport();
