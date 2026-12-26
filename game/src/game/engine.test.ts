import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  LAND_ZONES,
  CROP_MAP,
  CROPS,
  DAYS_PER_SEASON,
  GAME_ECONOMY,
  HYBRID_CROPS,
} from './data';
import {
  CURRENT_SAVE_VERSION,
  advanceToNextDay,
  breed,
  consumeOrder,
  getCompletableOrderCount,
  refreshOrder,
  computeSellAllPlan,
  consumeHarvestedCrop,
  createNewGameState,
  findHybridRecipe,
  getAffectedIndices,
  getEffectiveGrowDays,
  getSeedPrice,
  getSellPrice,
  migrateSave,
} from './engine';

function withFixedRandom<T>(value: number, fn: () => T): T {
  const orig = Math.random;
  Math.random = () => value;
  try {
    return fn();
  } finally {
    Math.random = orig;
  }
}

describe('getEffectiveGrowDays', () => {
  it('returns base growDays when planted in-season (seasonPenalty = 0)', () => {
    const radish = CROP_MAP.radish;
    const pumpkin = CROP_MAP.pumpkin;
    assert.equal(getEffectiveGrowDays({ seasonPenalty: 0 }, radish), radish.growDays);
    assert.equal(getEffectiveGrowDays({ seasonPenalty: 0 }, pumpkin), pumpkin.growDays);
  });

  it('adds +1 day when planted off-season (seasonPenalty = 1)', () => {
    const corn = CROP_MAP.corn;
    assert.equal(getEffectiveGrowDays({ seasonPenalty: 1 }, corn), corn.growDays + 1);
  });
});

describe('findHybridRecipe', () => {
  it('matches all 20 hybrid recipes in both (A, B) and (B, A) order', () => {
    assert.equal(HYBRID_CROPS.length, 20);
    for (const hybrid of HYBRID_CROPS) {
      assert.ok(hybrid.parents, `${hybrid.id} should define parents`);
      const [p1, p2] = hybrid.parents;
      assert.equal(findHybridRecipe(p1, p2)?.id, hybrid.id);
      assert.equal(findHybridRecipe(p2, p1)?.id, hybrid.id);
    }
  });

  it('returns null for non-matching pairs or identical crops', () => {
    assert.equal(findHybridRecipe('radish', 'radish'), null);
    assert.equal(findHybridRecipe('corn', 'corn'), null);
    assert.equal(findHybridRecipe('tomato', 'pumpkin'), null);
  });
});

describe('getSellPrice', () => {
  it('returns base sellPrice off-season without buffs and adds +10% in-season', () => {
    const state = createNewGameState();
    state.season = 'WINTER'; // carrot is SPRING/SUMMER -> off-season in WINTER
    const carrot = CROP_MAP.carrot;
    assert.equal(getSellPrice(carrot, 'normal', state), carrot.sellPrice);

    state.season = 'SPRING';
    assert.equal(
      getSellPrice(carrot, 'normal', state),
      Math.round(carrot.sellPrice * (1 + GAME_ECONOMY.inSeasonSellBonus))
    );
  });

  it('applies golden multiplier and stacks basket, pet, decor, and almanac bonuses up to cap', () => {
    const state = createNewGameState();
    state.season = 'SPRING';
    state.tools.basket = 2;
    const radish = CROP_MAP.radish;
    const expectedLv2 = Math.round(
      radish.sellPrice * (1 + GAME_ECONOMY.basketLv2SellBonus + GAME_ECONOMY.inSeasonSellBonus)
    );
    assert.equal(getSellPrice(radish, 'normal', state), expectedLv2);

    // Max stacked buffs + golden quality must stay capped at GAME_ECONOMY.maxSellMultiplier (x2.2)
    state.tools.basket = 3;
    state.placedDecors = ['rose_arch'];
    state.pets.pangpond.owned = true;
    state.permanentSellBonus = GAME_ECONOMY.almanacSellBonus;

    for (const crop of CROPS) {
      state.season = crop.seasons[0];
      const maxPrice = getSellPrice(crop, 'golden', state);
      const capPrice = Math.round(crop.sellPrice * GAME_ECONOMY.maxSellMultiplier);
      assert.ok(
        maxPrice <= capPrice,
        `${crop.id} sell price ${maxPrice} exceeded cap ${capPrice}`
      );
    }
  });
});

describe('advanceToNextDay', () => {
  it('grows watered crops by +1 (or +2 with fertilizer) and leaves unwatered crops unchanged', () => {
    const state = createNewGameState();
    state.tomorrowWeather = 'SUNNY';
    state.pets.mochi.owned = false; // isolate crop growth from Mochi auto-watering

    // Plot 0: watered tomato (0/4) -> should become 1/4
    state.plots[0] = {
      ...state.plots[0],
      tilled: true,
      watered: true,
      fertilized: false,
      cropId: 'tomato',
      growthDays: 0,
      seasonPenalty: 0,
      quality: 'normal',
    };
    // Plot 1: watered + fertilized tomato (0/4) -> should become 2/4
    state.plots[1] = {
      ...state.plots[1],
      tilled: true,
      watered: true,
      fertilized: true,
      cropId: 'tomato',
      growthDays: 0,
      seasonPenalty: 0,
      quality: 'normal',
    };
    // Plot 2: unwatered tomato (1/4) -> should stay 1/4
    state.plots[2] = {
      ...state.plots[2],
      tilled: true,
      watered: false,
      fertilized: false,
      cropId: 'tomato',
      growthDays: 1,
      seasonPenalty: 0,
      quality: 'normal',
    };

    const next = withFixedRandom(0.99, () => advanceToNextDay({ ...state, screen: 'PLAYING' }));
    assert.equal(next.day, 2);
    assert.equal(next.dayOfSeason, 2);
    assert.equal(next.screen, 'DAY_SUMMARY');
    assert.equal(next.energy, next.maxEnergy);
    assert.equal(next.plots[0].growthDays, 1);
    assert.equal(next.plots[1].growthDays, 2);
    assert.equal(next.plots[2].growthDays, 1);
    assert.equal(next.lastDaySummary?.cropsGrewCount, 2);
  });

  it('auto-waters all tilled plots on rainy mornings and transitions seasons after Day 7', () => {
    const state = createNewGameState();
    state.day = DAYS_PER_SEASON;
    state.dayOfSeason = DAYS_PER_SEASON;
    state.season = 'SPRING';
    state.tomorrowWeather = 'RAINY';
    state.plots[0] = { ...state.plots[0], tilled: true, watered: false };

    const next = withFixedRandom(0.5, () => advanceToNextDay({ ...state, screen: 'PLAYING' }));
    assert.equal(next.season, 'SUMMER');
    assert.equal(next.dayOfSeason, 1);
    assert.equal(next.weather, 'RAINY');
    assert.equal(next.plots[0].watered, true);
    assert.equal(next.lastDaySummary?.seasonChanged, true);
  });

  it('awards Pangpond morning coins and has Mochi water only planted immature plots', () => {
    const state = createNewGameState();
    state.tomorrowWeather = 'SUNNY';
    state.pets.mochi.owned = true;
    state.pets.pangpond.owned = true;
    const startCoins = state.coins;

    // Empty tilled plot should NOT be watered by Mochi when an immature planted plot exists
    state.plots[0] = { ...state.plots[0], tilled: true, watered: false, cropId: null };
    // Starter plot 7 has immature carrot (1/3)
    const next = withFixedRandom(0.9, () => advanceToNextDay({ ...state, screen: 'PLAYING' }));

    assert.equal(next.coins, startCoins + GAME_ECONOMY.pangpondMorningCoins);
    assert.ok(next.lastDaySummary?.mochiWateredPlots.includes(7));
    assert.equal(next.plots[0].watered, false);
  });
});

describe('migrateSave', () => {
  it('migrates legacy v1 placedDecors into decorSlots and clamps oversized growthDays', () => {
    const base = createNewGameState();
    const legacy = {
      ...base,
      saveVersion: undefined,
      day: 5,
      coins: 450,
      ownedDecors: ['white_fence', 'rose_arch'],
      placedDecors: ['white_fence', 'rose_arch'],
      decorSlots: undefined,
      lesson: undefined, tutorialStep: undefined,
      plots: base.plots.map((p, idx) =>
        idx === 0
          ? { ...p, tilled: true, cropId: 'radish', growthDays: 99, seasonPenalty: 0 }
          : idx === 1
          ? { ...p, tilled: true, cropId: 'corn', growthDays: 12, seasonPenalty: 1 }
          : p
      ),
    };

    const migrated = migrateSave(legacy);
    assert.equal(migrated.saveVersion, CURRENT_SAVE_VERSION);
    assert.equal(migrated.day, 5);
    assert.equal(migrated.coins, 450);
    assert.equal(migrated.decorSlots['slot_0'], 'white_fence');
    assert.equal(migrated.decorSlots['slot_4'], 'rose_arch');
    assert.deepEqual(migrated.placedDecors.sort(), ['rose_arch', 'white_fence']);
    assert.equal(migrated.plots[0].growthDays, CROP_MAP.radish.growDays);
    assert.equal(migrated.plots[1].growthDays, CROP_MAP.corn.growDays + 1);
    assert.equal(migrated.lesson.status, 'skipped'); // Day 5 veteran skips tutorial
    assert.equal(migrated.activeModal, 'NONE'); // Transient modal stripped
  });

  it('falls back safely to a fresh game state when given corrupt or non-object data', () => {
    const fallback = migrateSave(null);
    assert.equal(fallback.day, 1);
    assert.equal(fallback.coins, GAME_ECONOMY.startingCoins);
    assert.equal(fallback.plots.length, 24);
  });
});

describe('pricing, AoE, and inventory helpers', () => {
  it('computes off-season seed markup (x1.35 ceil) and 5-pack discount (5%)', () => {
    const tomato = CROP_MAP.tomato; // SUMMER crop
    assert.equal(getSeedPrice(tomato, 'SUMMER', 1), tomato.seedPrice);
    const offUnit = Math.ceil(tomato.seedPrice * GAME_ECONOMY.offSeasonSeedMultiplier);
    assert.equal(getSeedPrice(tomato, 'WINTER', 1), offUnit);
    assert.equal(
      getSeedPrice(tomato, 'SUMMER', 5),
      Math.round(tomato.seedPrice * 5 * (1 - GAME_ECONOMY.seedFivePackDiscount))
    );
  });

  it('restricts AoE indices to unlocked zones and preserves breeding/order reserves on sell-all', () => {
    const state = createNewGameState();
    state.unlockedZones = 1; // 3x3 top-left (cols 0..2, rows 0..2)
    // Center of 3x3 is index 7 (row 1, col 1)
    assert.equal(getAffectedIndices(7, 1, state.plots, 1).length, 1);
    assert.equal(getAffectedIndices(7, 2, state.plots, 1).length, 3);
    assert.equal(getAffectedIndices(7, 3, state.plots, 1).length, 9);

    state.harvested = { radish: { normal: 3, golden: 1 } };
    state.orders = [];
    const consumed = consumeHarvestedCrop(state.harvested, 'radish', 2);
    assert.deepEqual(consumed?.radish, { normal: 1, golden: 1 });

    const plan = computeSellAllPlan(state, {
      keepOneForBreeding: true,
      keepForOrders: false,
    });
    assert.equal(plan.keptCount, 1);
    assert.equal(plan.soldCount, 3);
    assert.deepEqual(plan.nextHarvested.radish, { normal: 1, golden: 0 });
  });
});

import {current,jobAction,lesson,progress,restoreLesson,saleProof,tip} from './lessons';

describe('Mochi lessons and noticeboard',()=>{
  function start(){
    const s=createNewGameState();s.screen='PLAYING';
    return s;
  }
  it('finds a lost basket in the plaza once and requires the whole bouquet',()=>{
    const a=jobAction(start(),'basket','accept',1);
    assert.equal(jobAction(a,'basket','find',1),a);
    const b=jobAction({...a,locationId:'plaza'},'basket','find',1);
    const c=jobAction(migrateSave(b),'basket','deliver',1);
    assert.equal(c.coins,a.coins+15);
    assert.equal(jobAction(c,'basket','deliver',1),c);
    const d=jobAction(c,'bouquet','accept',1);
    d.harvested.strawberry={normal:1,golden:0};
    assert.equal(jobAction(d,'bouquet','deliver',1),d);
    d.harvested.strawberry.golden++;
    assert.deepEqual(jobAction(d,'bouquet','deliver',1).harvested.strawberry,{normal:0,golden:0});
  });
  it('offers practice when broke, respects a full garden and leaves skipped lessons alone',()=>{
    const s=start();
    s.plots.forEach(x=>{x.cropId=null;x.growthDays=0});
    s.seeds={};s.harvested={};s.coins=0;
    assert.equal(tip(s).step,'buy');
    s.plots.forEach(x=>{x.cropId='carrot';x.watered=true});
    assert.equal(tip(s).step,'sleep');
    s.lesson.status='skipped';
    assert.equal(progress(s,{...s,day:2}).lesson,s.lesson);
  });
  it('migrates the five old steps, leaving previous opt-outs alone',()=>{
    ['harvest','hoe','plant','water','sleep'].forEach((step,i)=>assert.equal(restoreLesson(null,i).step,step));
    assert.equal(restoreLesson(undefined,null).status,'skipped');
    assert.equal(restoreLesson(undefined,undefined).status,'skipped');
  });
  it('requires a real sale and a successful seed award, including reverse order and reload',()=>{
    const s=start();
    assert.equal(saleProof(s,0,0),s.lesson);
    assert.equal(progress(s,{...s,activeModal:'SHOP'}).lesson.proof.sell,undefined);
    const fail=progress(s,{...s,breedFailCount:1,fertilizerCount:3});
    assert.ok(!fail.lesson.proof.breed);
    const result=progress(fail,{...fail,seeds:{...s.seeds,crystal_radish:2},
      hybridDiscoveryBanner:{cropId:'crystal_radish',totalSeeds:2,isNew:true,bonusSeed:false,fertilizerBonus:false}});
    const reload=migrateSave(result);
    reload.screen='PLAYING';
    assert.equal(reload.lesson.proof.breed,true);
    assert.equal(progress(reload,{...reload,coins:reload.coins+10,lesson:saleProof(reload,10,1)}).lesson.status,'completed');
  });
  it('protects the practice pair while selling the only radish, with opt out',()=>{
    const s=start();
    for(const id of ['radish','carrot','strawberry'])s.harvested[id]={normal:1,golden:0};
    const opts={keepOneForBreeding:false,keepForOrders:false,trainingPair:true};
    const plan=computeSellAllPlan(s,opts);
    assert.equal(plan.soldCount,1);
    assert.equal(plan.totalEarned,getSellPrice(CROP_MAP.radish,'normal',s));
    assert.deepEqual(Object.keys(plan.nextHarvested).sort(),['carrot','strawberry']);
    assert.equal(computeSellAllPlan(s,{...opts,trainingPair:false}).soldCount,3);
  });
  it('uses actual maturity and moisture with rain, pet watering and fertilizer',()=>{
    const s=start();
    s.lesson.proof.sell=true;
    s.plots[6].cropId='strawberry';s.plots[6].growthDays=0;
    assert.equal(tip(s).step,'water');
    for(const p of s.plots)p.watered=true;
    s.tomorrowWeather='RAINY';
    assert.equal(tip(advanceToNextDay({ ...s, screen: 'PLAYING' })).step,'sleep');
    s.tomorrowWeather='SUNNY';
    const next=advanceToNextDay({ ...s, screen: 'PLAYING' });
    assert.equal(tip(next).step,'sleep');
    s.plots[7].fertilized=true;
    assert.equal(tip(advanceToNextDay({ ...s, screen: 'PLAYING' })).index,7);
  });
  it('counts only new harvests, persists the seven-day deadline through a season and ignores old rounds',()=>{
    const s=start();s.day=7;
    const a=jobAction(s,'weekly','accept',7);
    const b=progress(a,{...a,todayStats:{...s.todayStats,harvestedCount:3}});
    const reload=migrateSave({...b,day:13});
    assert.equal(current(reload,'weekly')?.progress,3);
    reload.day=14;
    assert.equal(current(reload,'weekly'),undefined);
    const newer=jobAction(reload,'weekly','accept',14);
    assert.equal(jobAction(newer,'weekly','deliver',7),newer);
  });
  it('reserves accepted produce and credits delivery once without a sale',()=>{
    const a=jobAction(start(),'daily','accept',1);
    a.harvested.radish={normal:1,golden:0};
    assert.equal(computeSellAllPlan(a,{keepForOrders:false,keepOneForBreeding:false}).soldCount,0);
    const b=progress(a,jobAction(a,'daily','deliver',1));
    assert.equal(b.coins,a.coins+12);
    assert.equal(b.bonds.shopkeeper.score,a.bonds.shopkeeper.score+5);
    assert.equal(b.harvested.radish.normal,0);
    assert.ok(!b.lesson.proof.sell);
    assert.equal(jobAction(b,'daily','deliver',1),b);
  });
  it('saves partial mill contributions indefinitely, including golden items',()=>{
    const a=jobAction(start(),'mill','accept',1);
    a.harvested.carrot={normal:1,golden:1};
    const b=migrateSave({...jobAction(a,'mill','deliver',1),day:30});
    assert.equal(current(b,'mill')?.progress,2);
    b.harvested.carrot={normal:3,golden:0};
    const c=jobAction(b,'mill','deliver',1);
    assert.equal(c.coins,a.coins+100);
    assert.equal(jobAction(c,'mill','deliver',1),c);
  });
});

import {BASE_CROPS,SEASON_ORDER,originalIds,getPairKey} from './data';
import {marketFor,nextVisit,offers,recordPlant,trade} from './market';
import {generateCustomerOrder,getUnclaimedMilestoneCount,milestoneCount} from './engine';
import {CropIllustration} from '../components/StorybookArt';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

describe('Phase L collection and village market',()=>{
  it('renders all 160 model views, silhouettes and a unique reversible recipe per hybrid',()=>{
    assert.equal(BASE_CROPS.length,20);
    assert.equal(new Set(CROPS.map(c=>c.modelId)).size,40);
    assert.equal(new Set(HYBRID_CROPS.map(c=>getPairKey(...c.parents!))).size,20);
    for(const c of CROPS){
      for(const stage of [0,1,2,3]){
        for(const silhouette of [false,true]){
          const html=renderToStaticMarkup(createElement(CropIllustration,{cropId:c.id,size:18,stage,silhouette}));
          assert.match(html,/data-model="crop"/);
          assert.equal(html.includes('brightness-0'),silhouette);
          assert.equal(html.includes(c.nameTh),!silhouette);
          assert.doesNotMatch(html,/NaN|undefined/);
        }
      }
      if(!c.isHybrid||originalIds.has(c.id))continue;
      const [a,b]=c.parents!.map(id=>CROP_MAP[id]);
      assert.ok(!a.isHybrid&&!b.isHybrid);
      assert.equal(c.growDays,Math.max(a.growDays,b.growDays)+1);
      assert.equal(c.sellPrice,Math.round((a.sellPrice+b.sellPrice)*1.3/5)*5);
      assert.equal(c.seedPrice,Math.round(c.sellPrice*.35));
    }
  });
  it('separates original milestones from new discoveries and preserves claims',()=>{
    const s=createNewGameState();
    for(const id in s.almanac){
      if(!originalIds.has(id))delete s.almanac[id];
      else s.almanac[id].discovered=true;
    }
    s.claimedMilestones=['m_4','m_22'];
    const restored=migrateSave(s);
    assert.equal(Object.keys(restored.almanac).length,40);
    assert.deepEqual(restored.claimedMilestones,s.claimedMilestones);
    assert.equal(milestoneCount(restored.almanac,22),22);
    restored.almanac.carrot.discovered=false;
    restored.almanac.pea.discovered=true;
    assert.equal(milestoneCount(restored.almanac,22),21);
    assert.equal(milestoneCount(restored.almanac,30),22);
    for(const e of Object.values(restored.almanac))e.discovered=true;
    const before=getUnclaimedMilestoneCount(restored);
    restored.claimedMilestones.push('m_30','m_36','m_40');
    assert.equal(getUnclaimedMilestoneCount(migrateSave(restored)),before-3);
  });
  it('orders only obtainable crops in all seasons and keeps a breeding reserve',()=>{
    for(const season of SEASON_ORDER)for(let i=0;i<80;i++){
      for(const item of generateCustomerOrder(season,['pearl_pea'],i).items){
        const c=CROP_MAP[item.cropId];
        assert.ok(c.isHybrid?c.id==='pearl_pea':c.seasons.includes(season));
      }
    }
    const s=createNewGameState();
    for(const c of CROPS)s.harvested[c.id]={normal:1,golden:1};
    const plan=computeSellAllPlan(s,{keepForOrders:false,keepOneForBreeding:true});
    assert.equal(plan.soldCount,60);
    for(const c of BASE_CROPS)assert.equal(plan.nextHarvested[c.id].normal,1);
  });
  it('charges once per unit, saves stock, rejects stale orders and restocks at dawn',()=>{
    let s=createNewGameState();s.coins=500;
    const o=offers(s).find(x=>x.key==='flowers')!;
    for(let i=0;i<o.left;i++)s=trade(s,o.key,1);
    assert.equal(s.coins,500-o.price*3);
    const reloaded=migrateSave(s);
    assert.deepEqual(offers(reloaded),offers(s));
    assert.equal(trade(reloaded,'flowers',1),reloaded);
    const tomorrow=advanceToNextDay({ ...reloaded, screen: 'PLAYING' });
    assert.equal(trade(tomorrow,'flowers',1),tomorrow);
    assert.equal(offers(tomorrow).find(o=>o.key==='flowers')!.left,3);
    assert.equal(trade({...s,coins:0},'bread',1).coins,0);
  });
  it('checks time, visit days, profession unlocks and permanent kitchen delivery',()=>{
    const s=createNewGameState();s.coins=1000;
    for(const key of ['travel','night','muang','bread','ton'])assert.equal(trade(s,key,1),s);
    assert.equal(nextVisit(6),10);
    const visit={...s,day:3,market:marketFor(3)};
    assert.ok(trade(visit,'travel',3).coins<visit.coins);
    assert.equal(trade({...s,timePhase:'NIGHT'},'night',1).fertilizerCount,s.fertilizerCount+2);
    const m=recordPlant(s.market,'SPRING','pea');
    assert.equal(recordPlant(m,'SPRING','pea'),m);
    assert.equal(recordPlant(m,'SPRING','garlic'),m);
    assert.ok(trade({...s,market:recordPlant(m,'SPRING','lavender')},'ton',1).coins<s.coins);
    s.bonds.ton.score=10;
    assert.ok(trade(s,'ton',1).coins<s.coins);
    s.harvested.carrot={normal:0,golden:1};s.harvested.cabbage={normal:1,golden:0};
    const delivered=trade(s,'deliver',1);
    assert.equal(delivered.harvested.carrot.golden,0);
    assert.equal(delivered.harvested.cabbage.normal,0);
    assert.equal(trade(delivered,'deliver',1),delivered);
    assert.ok(migrateSave(advanceToNextDay({ ...delivered, screen: 'PLAYING' })).market.kitchen);
  });
});

import {CLASSIC_DECORS,DECORATIONS} from './data';
import {position,commitLayout,invalid} from './layout';
import {gifts,petSkill,recordRewards,refresh,reward,unlocked} from './rewards';
import {pieces} from './decorArt';

describe('Phase M gifts, companions and garden plans',()=>{
 it('keeps the seven visits across missed dates, midnight, sleeping and reloading',()=>{
   let s=createNewGameState();
   const start=s.rewards.date;
   for(let i=0;i<7;i++){
     const date=start+i*2;
     const day=refresh(s,date);
     assert.equal(gifts(day)[0].name,'ของขวัญวันที่ '+(i+1)+' จาก 7');
     s=reward(day,'visit','claim',date);
     assert.equal(reward(s,'visit','claim',date),s);
     s=migrateSave(advanceToNextDay({ ...s, screen: 'PLAYING' }));
     assert.equal(s.rewards.visits,i+1);
     assert.equal(reward(s,'visit','claim',date),s);
     assert.equal(refresh(s,date-1),s);
   }
   assert.equal(s.rewards.stamps,7);
   const day=refresh(s,start+14);
   assert.equal(reward(day,'visit','claim',start+12),day);
   assert.equal(gifts(day)[0].name,'ของขวัญวันที่ 1 จาก 7');
   const exchanged=reward(day,'cake','stamp',day.rewards.date);
   assert.equal(exchanged.coins,day.coins);
   assert.equal(exchanged.rewards.stamps,5);
   assert.equal(reward(exchanged,'cake','stamp',day.rewards.date),exchanged);
 });
 it('proves care, harvest and village actions separately and refuses premature claims',()=>{
   const s=createNewGameState();s.screen='PLAYING';
   assert.equal(reward(s,'care','claim',s.rewards.date),s);
   const next=structuredClone(s);
   next.pets.mochi.affection++;
   next.todayStats.harvestedCount=3;next.bonds.rose.talk++;
   const t=recordRewards(s,next);
   assert.ok(gifts(t).filter(g=>g.id!=='bonus').every(g=>g.ready));
   assert.equal(refresh(t,t.rewards.date+1).rewards.harvest,0);
 });
 it('credits rotating challenges only on real events, with no duplicate claim after sleep',()=>{
   const s=createNewGameState();s.screen='PLAYING';
   const date=Math.ceil(s.rewards.date/7)*7;
   s.rewards.date=date;
   const planted=structuredClone(s);
   planted.plots[0].cropId='pea';planted.plots[1].cropId='pea';
   const t=recordRewards(s,planted);
   assert.equal(t.rewards.bonus,2);
   const got=reward(t,'bonus','claim',date);
   assert.equal(got.fertilizerCount,s.fertilizerCount+1);
   const saved=migrateSave(advanceToNextDay({ ...got, screen: 'PLAYING' }));
   assert.equal(reward(saved,'bonus','claim',date),saved);
 });
 it('applies species skills to eligible beds only and boosts at heart ten',()=>{
   const s=createNewGameState();
   assert.equal(petSkill(s,'pangpond').n,0);
   s.pets.pangpond.owned=true;s.pets.marmalade.owned=true;
   assert.equal(petSkill(s,'mochi').plots[7].watered,true);
   assert.equal(petSkill(s,'mochi').plots[6].watered,false);
   assert.equal(petSkill(s,'pangpond').n,1);
   s.pets.pangpond.affection=9;
   assert.equal(petSkill(s,'pangpond').n,2);
   assert.equal(petSkill(s,'marmalade').plots[7].fertilized,true);
   s.pets.marmalade.pettedToday=true;
   assert.equal(petSkill(s,'marmalade').n,0);
   s.plots.forEach(p=>p.watered=true);
   assert.equal(petSkill(s,'mochi').n,0);
 });
 it('separates the six legacy bonuses, 24 store items and ten gifts',()=>{
   assert.equal(DECORATIONS.length,40);
   assert.equal(new Set(DECORATIONS.map(d=>d.id)).size,40);
   assert.equal(DECORATIONS.filter(d=>d.collection===5).length,10);
   for(const d of DECORATIONS.slice(6))assert.ok(pieces(d.id).length);
   const s=createNewGameState();s.coins=900;s.screen='PLAYING';
   assert.equal(reward(s,'rose_arch','buy',s.rewards.date),s);
   assert.equal(unlocked(s,'friend_ton'),false);
   s.bonds.ton.score=100;
   assert.equal(unlocked(s,'friend_ton'),true);
   s.harvested.strawberry={normal:3,golden:0};
   const berries=reward(s,'ribbon','buy',s.rewards.date);
   assert.equal(berries.harvested.strawberry.normal,2);
   assert.equal(reward(berries,'ribbon','buy',s.rewards.date),berries);
   const a=jobAction(berries,'bouquet','accept',1);
   const b=recordRewards(a,jobAction(a,'bouquet','deliver',1));
   assert.ok(unlocked(b,'rose_arch'));
   assert.ok(unlocked(migrateSave({...b,day:22}),'rose_arch'));
 });
 it('migrates all six original slots and repairs invalid overlap without selling anything',()=>{
   const s=createNewGameState();
   const ownedDecors=CLASSIC_DECORS.map(d=>d.id);
   const decorSlots=Object.fromEntries(ownedDecors.map((id,i)=>['slot_'+i,id]));
   const old=migrateSave({...s,ownedDecors,decorSlots,placements:undefined,rewards:undefined,maxEnergy:50});
   assert.equal(old.placements.length,6);
   assert.deepEqual(old.decorSlots,decorSlots);
   assert.equal(old.maxEnergy,50);
   const bad=migrateSave({...old,placements:[position('white_fence',2,7),position('flower_bed',2,7)]});
   assert.equal(bad.placements.length,1);
   assert.equal(bad.maxEnergy,40);
   assert.equal(bad.coins,s.coins);
   assert.ok(bad.layoutNotice);
   assert.deepEqual(bad.ownedDecors,ownedDecors);
   assert.equal(migrateSave(bad).maxEnergy,40);
 });
 it('checks bounds, gate, spawn, beds, overlapping, blocked routes and forged footprints',()=>{
   const s=createNewGameState();s.ownedDecors=['swing','tea','cake','flower_bed'];
   for(const list of [[position('swing',9,7)],[position('swing',3,0)],[position('swing',1,4)],
     [position('tea',3,3)],[position('swing',1,7),position('cake',2,7)],
     [position('tea',1,2),position('cake',8,2)],[position('tent',2,7)],
     [{...position('swing',1,7),footprint:[1,1] as [number,number]}]]){
     assert.ok(invalid(list,s.ownedDecors));assert.equal(commitLayout(s,list),s);
   }
   const a=commitLayout(s,[position('swing',9,4,90),position('flower_bed',2,7)]);
   assert.equal(a.maxEnergy,50);
   const b=migrateSave(commitLayout(a,a.placements));
   assert.deepEqual(b.placements,a.placements);
   const c=commitLayout(b,[]);
   assert.equal(c.maxEnergy,40);assert.equal(c.energy,s.energy);assert.equal(c.coins,s.coins);
 });
});

import {nextGardenGoal,readyRecipe} from './goals';
describe('Phase N',()=>{
 it('excludes produce pledged to the bouquet from new recipe clues',()=>{
   const s=createNewGameState();
   s.harvested={carrot:{normal:1,golden:0},strawberry:{normal:2,golden:0}};
   assert.equal(readyRecipe(s)?.id,'rainbow_carrot');
   assert.equal(readyRecipe(jobAction(s,'bouquet','accept',s.day)),undefined);
 });
 it('allows a garden-only route to the classic arch and charges the full price once',()=>{
   const s=createNewGameState();
   s.coins=700;
   assert.equal(reward(s,'rose_arch','buy',s.rewards.date),s);
   s.almanac.rose_radish.discovered=true;
   const b=reward(s,'rose_arch','buy',s.rewards.date);
   assert.equal(b.coins,0);
   assert.ok(b.ownedDecors.includes('rose_arch'));
   assert.equal(b.rewards.rose,false);
   assert.equal(reward(b,'rose_arch','buy',b.rewards.date),b);
 });
 it('keeps all hybrid seeds profitable and preserves low tier prices',()=>{
   for(const c of HYBRID_CROPS){
     const s=createNewGameState();
     const price=getSeedPrice(c,s.season);
     assert.equal(price,c.seedPrice+Math.round(Math.max(0,c.sellPrice-220)*.65));
     assert.ok(price<getSellPrice(c,'normal',s));
     assert.equal(getSeedPrice(c,'WINTER'),price);
   }
   assert.equal(getSeedPrice(CROP_MAP.moon_pumpkin,'SPRING'),232);
   assert.deepEqual(LAND_ZONES.map(x=>x.price),[220,420,540]);
 });
 it('restores known visits once and preserves old saves and the day goal',()=>{
   const s=createNewGameState();
   assert.match(nextGardenGoal(s),/1 แปลง/);
   s.plots[6].cropId=null;
   assert.match(nextGardenGoal(s),/100 เหรียญ/);
   const restored=migrateSave({...s,locationId:'shop',visited:['home','home','nope','plaza']});
   assert.deepEqual([...restored.visited].sort(),['garden','home','shop']);
   assert.deepEqual(migrateSave({...s,visited:undefined}).visited,['garden']);
 });
});

import {batch,fee,saleCredit,nurseryChoice,themes} from './gardenClub';
describe('Phase N.2 • optional garden club',()=>{
 it('only redeems a paid packet once a game day and does not grant discovery',()=>{
   const s=createNewGameState();
   s.coins=fee*2;
   const id=nurseryChoice(s)!.id,date=s.rewards.date;
   const redeem=(g:typeof s,crop=id)=>reward(g,crop,'nursery',g.rewards.date);
   assert.equal(redeem(s),s);
   s.rewards=saleCredit(s,batch*2+3);
   const poor={...s,coins:fee-1};
   assert.equal(redeem(poor),poor);
   assert.equal(redeem(s,'carrot'),s);
   assert.equal(reward(s,id,'nursery',date-1),s);
   const a=redeem(s);
   assert.equal(a.coins,fee);
   assert.equal(a.seeds[id],1);
   assert.equal(a.almanac[id].discovered,false);
   assert.equal(a.rewards.club.sold,batch+3);
   const saved=refresh(migrateSave(a),date+2);
   const other=nurseryChoice(saved)!.id;
   assert.notEqual(other,id);
   assert.equal(redeem(saved,other),saved);
   const b=advanceToNextDay({ ...saved, screen: 'PLAYING' });
   assert.equal(redeem(b,id),b);
   b.seeds[id]=0;
   b.plots[0].cropId=id;
   assert.equal(nurseryChoice(b)?.id,other);
   const next=redeem(b,other);
   assert.equal(next.rewards.club.sold,3);
   assert.equal(next.coins,0);
   for(const h of HYBRID_CROPS)b.almanac[h.id].discovered=true;
   assert.equal(nurseryChoice(b),undefined);
 });
 it('lets large farms use a partial sales balance without a second daily claim',()=>{
   const s=createNewGameState(),id=nurseryChoice(s)!.id,date=s.rewards.date;
   const fast=(g:typeof s)=>reward(g,id,'express',date);
   s.coins=9000;
   s.rewards=saleCredit(s,40);
   assert.equal(fast(s),s);
   s.unlockedZones=4;
   const a=fast(s);
   assert.equal(a.coins,5000);
   assert.equal(a.rewards.club.sold,20);
   assert.equal(reward(a,nurseryChoice(a)!.id,'express',date),a);
   s.rewards=saleCredit(s,5);
   assert.equal(fast(s),s);
 });
 it('keeps purchased effects and permits free changes only for owned themes',()=>{
   const s=createNewGameState(),t=themes[0],date=s.rewards.date;
   const buy=(g:typeof s)=>reward(g,t.id,'festival',date);
   s.coins=t.price;
   assert.equal(buy(s),s);
   s.unlockedZones=4;
   assert.equal(reward(s,t.id,'equip',date),s);
   const a=buy(s);
   assert.equal(a.coins,0);
   assert.equal(a.rewards.club.active,t.id);
   const b=migrateSave({...a,coins:t.price});
   assert.equal(buy(b),b);
   const off=reward(b,'','equip',date);
   assert.equal(off.rewards.club.active,'');
   assert.equal(reward(off,t.id,'equip',date).coins,t.price);
   assert.equal(reward(off,themes[1].id,'equip',date),off);
   assert.equal(reward(off,'garbage','festival',date),off);
 });
 it('migrates legacy saves without granting credit or removing daily claims',()=>{
   const s=createNewGameState();
   const a=reward(s,'visit','claim',s.rewards.date);
   const b=migrateSave({...a,rewards:{...a.rewards,club:undefined}});
   assert.deepEqual(b.rewards.club,{sold:0,owned:[],active:'',last:0});
   assert.deepEqual(b.rewards.claimed,['visit']);
   const c=migrateSave({...a,rewards:{...a.rewards,club:{sold:-1,owned:['bad'],active:'bad'}}});
   assert.deepEqual(c.rewards.club,b.rewards.club);
 });
 it('tills first then finds missing seeds, respects affection, crops and the daily cap',()=>{
   const s=createNewGameState(),dog=s.pets.pangpond;
   dog.owned=true;
   const assist=()=>petSkill(s,'pangpond');
   assert.equal(assist().packet,undefined);
   for(const p of s.plots)if(p.zone===1)p.tilled=true;
   s.seeds.strawberry=0;
   assert.deepEqual(assist().packet,{id:'strawberry',qty:1});
   dog.affection=9;
   assert.equal(assist().packet?.qty,2);
   s.plots[0].cropId='strawberry';
   assert.notEqual(assist().packet?.id,'strawberry');
   dog.pettedToday=true;
   assert.equal(assist().packet,undefined);
   dog.pettedToday=false;
   for(const c of CROPS)s.seeds[c.id]=1;
   assert.equal(assist().packet,undefined);
 });
});

import {skyFor} from './sky';
describe('shared sky preview',()=>{
  it('keeps the simulation independent from travel, lighting and watering',()=>{
    const state=createNewGameState();
    state.weather='RAINY';
    state.timePhase='AFTERNOON';
    const preview={time:'NIGHT',weather:'CLOUDY'} as const;
    for(const location of ['garden','plaza','shop','creek','kitchen'] as const){
      state.locationId=location;
      assert.deepEqual(skyFor(state,preview),{phase:'NIGHT',night:true,weather:'CLOUDY',simulated:true});
    }
    assert.deepEqual(skyFor(state,{}),{phase:'AFTERNOON',night:false,weather:'RAINY',simulated:false});
    assert.equal(skyFor(state,{time:'NIGHT'}).weather,'RAINY');
  });
});

it('ignores sleep at the title and repeated sleep during the summary', () => {
  const title = createNewGameState();
  assert.equal(advanceToNextDay(title), title);
  const summary = advanceToNextDay({ ...title, screen: 'PLAYING' });
  assert.equal(summary.day, title.day + 1);
  assert.equal(summary.screen, 'DAY_SUMMARY');
  assert.equal(advanceToNextDay(summary), summary);
});

it('keeps order IDs unique at a fixed clock and skips a loaded collision', t => {
  t.mock.method(Date, 'now', () => 42);
  const state = withFixedRandom(0, createNewGameState);
  assert.equal(new Set(state.orders.map(o => o.id)).size, 3);
  const sequence = Number(state.orders[2].id.split('_').at(-1));
  state.orders[0].id = 'ord_42_' + (sequence + 1);
  const next = generateCustomerOrder(state.season, [], 1, state.orders);
  assert.ok(!state.orders.some(o => o.id === next.id));
});

it('repairs duplicate IDs on import and preserves them on the next load', () => {
  const state = createNewGameState();
  state.orders[1].id = state.orders[0].id;
  const restored = migrateSave(state);
  assert.equal(new Set(restored.orders.map(o => o.id)).size, 3);
  assert.deepEqual(migrateSave(restored).orders, restored.orders);
});

it('refresh charges once, excludes current customers and ignores stale IDs', () => {
  const state = createNewGameState();
  const id = state.orders[0].id;
  const next = withFixedRandom(0, () => refreshOrder(state, id));
  assert.equal(next.coins, state.coins - GAME_ECONOMY.orderRefreshCost);
  assert.ok(!state.orders.some(o => o.avatarKey === next.orders[0].avatarKey));
  assert.deepEqual(next.orders.slice(1), state.orders.slice(1));
  assert.equal(refreshOrder(next, id), next);
  const poor = { ...state, coins: 0 };
  assert.equal(refreshOrder(poor, id), poor);
});

import { socialize } from './village';
import { sellBreakdown } from './pricing';
import { parseSave, serialize } from './storage';

describe('gameplay audit', () => {
  function garden() {
    const s = createNewGameState();
    s.screen = 'PLAYING';
    s.harvested.radish = { normal: 2, golden: 0 };
    s.harvested.carrot = { normal: 3, golden: 0 };
    s.harvested.strawberry = { normal: 1, golden: 0 };
    return s;
  }

  it('substitutes planting before introductions and keeps partial progress after unlocking', () => {
    const s = garden();
    s.rewards.date = Math.ceil(s.rewards.date / 7) * 7 + 2;
    assert.match(gifts(s)[3].name, /ปลูกเมล็ด/);
    const planted = structuredClone(s);
    planted.plots.find(p => !p.cropId)!.cropId = 'radish';
    const next = recordRewards(s, planted);
    const met = recordRewards(next, socialize(next, 'may'));
    assert.match(gifts(migrateSave(met))[3].name, /ปลูกเมล็ด 1\/2/);
    const later = refresh(met, met.rewards.date + 7);
    assert.match(gifts(later)[3].name, /ให้ของขวัญเพื่อน 0\/1/);
    const given = recordRewards(later, socialize(later, 'may', { crop: 'strawberry', quality: 'normal' }));
    assert.ok(gifts(given)[3].ready);
  });

  it('requires greenhouse experience and a free recipe before assigning breeding', () => {
    const s = garden();
    s.rewards.date = Math.ceil(s.rewards.date / 7) * 7 + 3;
    assert.match(gifts(s)[3].name, /ปลูกเมล็ด/);
    s.visited.push('glass');
    assert.match(gifts(jobAction(s, 'mill', 'accept', s.day))[3].name, /ปลูกเมล็ด/);
    assert.match(gifts(s)[3].name, /ผสมพันธุ์/);
    const result = recordRewards(s, breed(s, 'carrot', 'strawberry'));
    assert.match(gifts(migrateSave(result))[3].name, /ผสมพันธุ์สำเร็จ 1\/1/);
    assert.equal(reward(result, 'bonus', 'claim', s.rewards.date).fertilizerCount, s.fertilizerCount + 1);
  });

  it('refunds half the base seed cost once, surviving discovery, reload and a second failure', () => {
    const s = garden();
    s.season = 'WINTER';
    assert.equal(breed(s, 'carrot', 'carrot'), s);
    assert.equal(breed(s, 'carrot', 'corn'), s);
    const failed = breed(s, 'radish', 'carrot', true);
    assert.equal(failed.coins, s.coins + 12);
    assert.equal(failed.todayStats.coinsEarned, 12);
    assert.equal(failed.fertilizerCount, s.fertilizerCount + 1);
    const success = breed(failed, 'carrot', 'strawberry', true);
    assert.equal(success.breedFailCount, 0);
    assert.equal(success.hybridDiscoveryBanner?.totalSeeds, 3);
    assert.equal(success.fertilizerCount, s.fertilizerCount);
    const copy = parseSave(serialize(success));
    assert.equal(copy.status, 'ok');
    const again = breed(copy.state, 'carrot', 'radish');
    assert.equal(again.coins, failed.coins);
    assert.equal(again.breedFailCount, 1);
    assert.equal(again.fertilizerCount, s.fertilizerCount + 1);
  });

  it('infers previous failures from old saves without penalizing untouched gardens', () => {
    for (const saveVersion of [1, 2, 3]) {
      const old = { ...garden(), saveVersion, firstBreedRefundUsed: undefined };
      for (const history of [{}, { triedPairs: ['carrot|radish'] }, { breedFailCount: 1 }]) {
        const copy = parseSave(JSON.stringify({ ...old, ...history }));
        assert.equal(copy.status, 'ok');
        assert.equal(breed(copy.state, 'carrot', 'radish').coins, old.coins + (Object.keys(history).length ? 0 : 12));
      }
    }
  });

  it('keeps the last daily radish for its job when delivering an order', () => {
    const s = jobAction(garden(), 'daily', 'accept', 1);
    const order = { ...s.orders[0], items: [{ cropId: 'radish', count: 2 }] };
    s.orders = [order];
    assert.equal(consumeOrder(s, order), null);
    assert.equal(getCompletableOrderCount(s), 0);
    s.harvested.radish.golden = 1;
    assert.equal(getCompletableOrderCount(s), 1);
    const harvested = consumeOrder(s, order)!;
    assert.deepEqual(harvested.radish, { normal: 0, golden: 1 });
    assert.ok(jobAction({ ...s, harvested }, 'daily', 'deliver', 1).board.daily?.claimed);
  });

  it('respects partially delivered mill reservations and consumes only the surplus', () => {
    const accepted = jobAction(garden(), 'mill', 'accept', 1);
    const s = jobAction(accepted, 'mill', 'deliver', 1);
    s.harvested.carrot = { normal: 1, golden: 1 };
    assert.equal(breed(s, 'carrot', 'strawberry'), s);
    assert.equal(breed(s, 'radish', 'carrot'), s);
    s.harvested.carrot.normal++;
    const result = breed(s, 'carrot', 'strawberry');
    assert.deepEqual(result.harvested.carrot, { normal: 1, golden: 1 });
    assert.equal(result.hybridDiscoveryBanner?.cropId, 'rainbow_carrot');
  });

  it('blocks gifts reserved for a bouquet, including golden produce', () => {
    const s = jobAction(garden(), 'bouquet', 'accept', 1);
    s.harvested.strawberry.golden = 1;
    const gift = { crop: 'strawberry', quality: 'golden' } as const;
    assert.equal(socialize(s, 'rose', gift), s);
    s.harvested.strawberry.normal++;
    const given = socialize(s, 'rose', gift);
    assert.equal(given.harvested.strawberry.golden, 0);
    assert.equal(given.bonds.rose.gift, 1);
    assert.ok(jobAction(given, 'bouquet', 'deliver', 1).board.bouquet?.claimed);
  });

  it('guides a garden from a first hybrid to the album, placed decor and friendship', () => {
    const s = garden();
    s.unlockedZones = 4;
    assert.match(nextGardenGoal(s), /ลองผสม/);
    assert.match(nextGardenGoal(jobAction(s, 'mill', 'accept', 1)), /ลูกผสมแรก/);
    const next = breed(s, 'carrot', 'strawberry');
    assert.match(nextGardenGoal(next), /สมุด/);
    for (const id of originalIds) next.almanac[id].discovered = true;
    assert.match(nextGardenGoal(next), /ของตกแต่งชิ้นแรก/);
    next.ownedDecors = ['rose_arch'];
    assert.match(nextGardenGoal(next), /จากคลัง/);
    next.placedDecors = ['rose_arch'];
    next.bonds.rose.score = 9;
    assert.match(nextGardenGoal(next), /โรส.*9\/10/);
    for (const bond of Object.values(next.bonds)) bond.score = 10;
    assert.match(nextGardenGoal(next), /ตลาด/);
  });

  it('lists only active bonuses and caps the actual unit price at 2.2', () => {
    const s = garden();
    const crop = CROP_MAP.radish;
    s.tools.basket = 3;
    s.pets.pangpond.owned = true;
    s.placedDecors = ['rose_arch'];
    s.permanentSellBonus = GAME_ECONOMY.almanacSellBonus;
    const price = sellBreakdown(crop, 'golden', s);
    assert.deepEqual(price.bonuses.map(b => b.amount), [0.5, 0.3, 0.08, 0.05, 0.15, 0.1]);
    assert.equal(price.multiplier.toFixed(2), '2.18');
    assert.equal(price.capped, false);
    assert.equal(sellBreakdown(CROP_MAP.rainbow_carrot, 'normal', s).bonuses.length, 4);
    s.permanentSellBonus = 0.25;
    const capped = sellBreakdown(crop, 'golden', s);
    assert.equal(capped.capped, true);
    assert.equal(capped.multiplier, 2.2);
    assert.equal(capped.price, Math.round(crop.sellPrice * 2.2));
    assert.equal(getSellPrice(crop, 'golden', s), capped.price);
  });

  it('applies the work clock to bread while preventing time from moving backwards', () => {
    const s = garden();
    assert.equal(trade(s, 'bread', 1), s);
    assert.match(offers(s).find(o => o.key === 'night')!.lock, /16%/);
    s.energy = 10;
    const result = trade(s, 'bread', 1);
    assert.equal(result.energy, 15);
    assert.equal(result.timePhase, 'EVENING');
    const more = trade(result, 'bread', 1);
    assert.equal(more.energy, 20);
    assert.equal(more.timePhase, 'EVENING');
    const night = { ...s, timePhase: 'NIGHT' as const };
    assert.equal(trade(night, 'bread', 1), night);
  });
});

it('combines duplicate imported order rows before displaying and consuming stock', () => {
  const s = createNewGameState();
  s.harvested.carrot = {normal: 2, golden: 1};
  const items = [{cropId: 'carrot', count: 2}, {cropId: 'carrot', count: 2}];
  s.orders = [{...s.orders[0], items}];
  assert.equal(consumeOrder(s, s.orders[0]), null);
  const parsed = parseSave(JSON.stringify(s));
  assert.equal(parsed.status, 'ok');
  const game = parsed.state;
  assert.deepEqual(game.orders[0].items, [{cropId: 'carrot', count: 4}]);
  assert.equal(getCompletableOrderCount(game), 0);
  game.harvested.carrot.golden++;
  assert.equal(getCompletableOrderCount(game), 1);
  assert.deepEqual(consumeOrder(game, game.orders[0])?.carrot, {normal: 0, golden: 0});
  items[0].count = Number.MAX_SAFE_INTEGER;
  assert.equal(parseSave(JSON.stringify(s)).status, 'invalid');
});
