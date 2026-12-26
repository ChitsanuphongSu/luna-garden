import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fans,tastes,recipeIds,customers,operate,quote,stock,raw,price,margin,LAND,millOpen,cornDue,type Recipe} from './business';
import {advanceToNextDay,createNewGameState,getAffectedIndices,getSellPrice} from './engine';
import {parseSave,serialize} from './storage';
import {jobAction,tip} from './lessons';
import {CROP_MAP} from './data';
import {workArea} from './useGameActions';
import type {GameState} from './types';

function reload(s:GameState){
  const parsed=parseSave(serialize(s));
  assert.equal(parsed.status,'ok');
  return parsed.state;
}
function base(){
  const s=createNewGameState();
  s.unlockedZones=4;s.coins=8000;
  for(const id of ['carrot','corn','strawberry','sweet_potato','pumpkin','garlic'])
    s.harvested[id]={normal:15,golden:2};
  return operate(s,'land');
}
function cook(s:GameState,cook:Recipe,gold=false){
  const {lot,reason}=quote(s,cook,gold);
  assert.equal(reason,'');
  const a={cook,gold,jobId:lot.jobId};
  const next=operate(s,a);
  assert.notEqual(next,s);
  assert.equal(operate(next,a),next);
  return next;
}
function collect(s:GameState){
  for(const l of s.business.lots.filter(l=>l.status==='ready')){
    s=operate(s,{claim:l.jobId});
    assert.equal(operate(s,{claim:l.jobId}),s);
  }
  return reload(s);
}
test('old save and land gates, no repeat charge or changes to 24 plots',()=>{
  const s=createNewGameState();
  const legacy=JSON.parse(serialize(s));
  delete legacy.business;
  const loaded=parseSave(JSON.stringify(legacy));
  assert.equal(loaded.status,'ok');
  assert.deepEqual(loaded.state.business.plots,[]);
  assert.equal(operate(s,'land'),s);
  s.unlockedZones=4;
  s.coins=LAND-1;
  assert.equal(operate(s,'land'),s);
  s.coins++;
  const a=reload(operate(s,'land'));
  assert.equal(a.coins,0);
  assert.equal(operate(a,'land'),a);
  assert.deepEqual(a.plots,s.plots);
  assert.deepEqual(a.business.plots.map(p=>[p.areaId,p.tileId]),Array.from({length:9},(_,i)=>['creek',i]));
  assert.deepEqual(getAffectedIndices(2,2,a.business.plots,4),[1,2]);
  assert.deepEqual(getAffectedIndices(8,3,a.business.plots,4),[4,5,7,8]);
  assert.equal(getAffectedIndices(4,3,a.business.plots,4).length,9);
});
test('creek tools plant, grow and harvest into shared stock without touching main plots',()=>{
  let s=base();
  const original=structuredClone(s.plots);
  s.tools={hoe:3,water:3,basket:3};
  s.seeds.carrot=1;
  s.selectedSeedId='carrot';
  const use=(activeTool:GameState['activeTool'])=>{
    const old=s.plots;
    s=workArea({...s,activeTool,activeModal:'CREEK'},'creek',4).next;
    assert.equal(old,s.plots);
  };
  use('HOE');use('SEED');
  assert.equal(s.seeds.carrot,0);
  for(let i=0;i<CROP_MAP.carrot.growDays;i++){
    use('WATER');
    s=reload(sleep(s));
  }
  const total=()=>s.harvested.carrot.normal+s.harvested.carrot.golden;
  const before=total();
  use('HARVEST');
  assert.equal(total(),before+1);
  assert.equal(s.business.plots[4].cropId,null);
  assert.deepEqual(s.plots.map(p=>p.cropId),original.map(p=>p.cropId));

});
test('explicit gold only, raw value includes live fresh bonuses, no partial payments',()=>{
  const s=base();
  s.harvested.carrot.normal=0;
  const q=quote(s,'soup',false);
  assert.ok(q.reason);
  assert.equal(operate(s,{cook:'soup',gold:false,jobId:q.lot.jobId}),s);
  const next=cook(s,'soup',true);
  assert.equal(next.harvested.carrot.golden,1);
  assert.equal(next.harvested.pumpkin.normal,15);
  assert.equal(raw(next.business.lots[0]),['pumpkin','carrot'].reduce((n,id)=>n+getSellPrice(CROP_MAP[id],'golden',s),0));
  assert.ok(quote({...s,coins:0},'cake',false).reason);
  const reserved=jobAction(s,'bouquet','accept',s.day);
  reserved.harvested.strawberry={normal:3,golden:0};
  assert.ok(quote(reserved,'jam',false).reason);
});
test('queue, listings, day summary and unsold units survive every reload once',()=>{
  let s=base();
  for(let i=0;i<3;i++)s=reload(cook(s,'jam'));
  assert.equal(s.harvested.strawberry.normal,9);
  assert.ok(quote(s,'cake',false).reason);
  assert.equal(operate(s,{claim:'1-0'}),s);
  s=collect(reload(sleep(s)));
  assert.equal(stock(s.business,'jam').length,3);
  const list={list:'jam' as const,qty:3,rate:120,first:'1-0'};
  for(const qty of [-1,0,4,1.5])assert.equal(operate(s,{...list,qty}),s);
  assert.equal(operate(s,{...list,rate:900}),s);
  s=reload(operate(s,list));
  assert.equal(operate(s,list),s);
  const prev=s;
  s=reload(sleep(s));
  assert.equal(s.coins,prev.coins+price(prev.business.lots[0]));
  assert.equal(stock(s.business,'jam').length,2);
  assert.equal(s.business.history.length,1);
  assert.deepEqual(reload(s).lastDaySummary,s.lastDaySummary);
  assert.equal(sleep(s).coins,s.coins);
});
test('old mill progress counts and same community award cannot pay twice',()=>{
  const s=base();
  s.harvested.carrot={normal:2,golden:0};
  const partial=reload(jobAction(jobAction(s,'mill','accept',1),'mill','deliver',1));
  assert.equal(cornDue(partial),6);
  const done=reload(operate(partial,'mill'));
  assert.equal(done.harvested.corn.normal,9);
  assert.equal(done.coins,s.coins+100);
  assert.equal(jobAction(done,'mill','deliver',1),done);
  const prior=base();
  const old=reload(jobAction(jobAction(prior,'mill','accept',1),'mill','deliver',1));
  assert.ok(millOpen(old));
  assert.equal(operate(old,'mill'),old);
});
test('mill, hive, bakery, sale and rod preserve the whole cost chain',()=>{
  let s=operate(operate(base(),'mill'),'hive');
  assert.equal(s.harvested.corn.normal,5);
  assert.equal(operate(s,'rod'),s);
  s=cook(cook(s,'flour'),'honey');
  assert.ok(quote(s,'honey',false).reason);
  s=collect(reload(sleep(s)));
  const input=raw(s.business.lots[0]);
  s=reload(cook(operate(s,'bread'),'bread'));
  assert.equal(s.business.lots.length,1);
  const bread=s.business.lots[0];
  assert.equal(bread.fee,38);
  assert.equal(raw(bread),input);
  assert.equal(margin(bread),170);
  assert.equal(bread.parents.length,2);
  s=collect(sleep(s));
  s=operate(s,{list:'bread',first:bread.jobId,qty:1,rate:100});
  s=operate(reload(sleep(s)),'rod');
  assert.ok(s.business.rod);
  assert.equal(cook(s,'fish').harvested.garlic.normal,14);
});
test('bad duplicate lots and mixed areas cannot silently replace the save',()=>{
  const s=cook(base(),'cake');
  s.business.lots.push(s.business.lots[0]);
  assert.equal(parseSave(serialize(s)).status,'invalid');
  s.business.lots.pop();
  s.business.plots[0].areaId='garden';
  assert.equal(parseSave(serialize(s)).status,'invalid');
});

import {route,walkable,spawn,schedule,ids} from './village';
import {residents} from './residents';
import {center} from '../world/models';
import {counter} from '../world/creekModels';

test('3D creek restores only purchased land and supports the shared tool transaction',()=>{
  const empty=reload({...createNewGameState(),locationId:'creek'});
  assert.equal(empty.locationId,'plaza');
  const s=reload({...base(),locationId:'creek',activeTool:'HOE'});
  assert.equal(s.locationId,'creek');
  const next=workArea(s,'creek',4);
  assert.equal(next.next.plots,s.plots);
  assert.equal(next.next.business.plots[4].tilled,true);
  assert.equal(next.effects?.plotFx?.[0].kind,'hoe');
  assert.equal(workArea(empty,'creek',0).next,empty);
  assert.equal(reload({...s,locationId:'plaza',spawnId:'stall'}).spawnId,'stall');
});

test('creek routes link all beds, kitchen and return bridge without crossing the water or stove',()=>{
  const nodes=base().business.plots.map(p=>{
    const [x,z]=center(p,false);
    return {x,z};
  });
  nodes.push(spawn('creek','entrance'),{x:-7.5,z:3.5},counter);
  for(const from of nodes)for(const to of nodes){
    if(from===to)continue;
    const path=route(from,to,'creek');
    assert.ok(path.length);
    assert.ok(path.every(p=>walkable(p,'creek')));
  }
  assert.ok(!walkable({x:-7,z:2},'creek'));
  assert.ok(!walkable({x:-2,z:-3},'creek'));
  assert.ok(!walkable({x:-.85,z:-.82},'creek'));
});

test('every stall customer can arrive and leave from each daily schedule',()=>{
  for(const npc of ids)for(const period of ['MORNING','AFTERNOON','EVENING','NIGHT'] as const){
    const {start,end}=schedule(npc,period);
    for(const x of [4,1,2.5]){
      const stop={x,z:9.5};
      assert.ok(route(start,stop).length);
      assert.ok(route(stop,end).length);
    }
  }
});

test('customer reservations follow price, do not pay early and match settled receipts',()=>{
  let s=collect(sleep(cook(cook(cook(base(),'jam'),'cake'),'soup')));
  const prev=s.coins;
  for(const [i,lot] of s.business.lots.entries())
    s=operate(s,{list:lot.recipeId,first:lot.jobId,qty:1,rate:[120,100,90][i]});
  const buyers=customers(s.business,s.day);
  assert.deepEqual(buyers.map(b=>b.lot.recipeId),['soup','cake']);
  assert.equal(new Set(buyers.map(b=>b.npc)).size,2);
  assert.deepEqual(customers(reload(s).business,s.day),buyers);
  assert.equal(s.coins,prev);
  const revised=operate(s,{remove:buyers[0].lot.jobId});
  assert.deepEqual(customers(revised.business,s.day).map(b=>b.lot.recipeId),['cake']);
  const closed=reload(sleep(s));
  assert.equal(closed.coins,prev+buyers.reduce((n,b)=>n+price(b.lot),0));
  for(const {npc,lot} of buyers)assert.ok(closed.business.history.some(line=>
    line.includes(residents[npc][0]+' ซื้อ')&&line.includes('#'+lot.jobId)));
  assert.equal(stock(closed.business,'jam').length,1);
  assert.deepEqual(customers(closed.business,closed.day),[]);
  assert.equal(sleep(closed).coins,closed.coins);
});

import {workplace,stations as cookingStations} from '../world/kitchen';
test('kitchen entry, work surfaces, exit and save stay reachable with purchased land',()=>{
  assert.equal(reload({...createNewGameState(),locationId:'kitchen'}).locationId,'plaza');
  const entered=reload({...base(),locationId:'kitchen'});
  assert.equal(entered.locationId,'kitchen');
  const queued=reload(cook(entered,'soup'));
  assert.equal(queued.locationId,'kitchen');
  assert.equal(queued.business.lots.length,1);
  const outside=spawn('creek','kitchen');
  assert.ok(walkable(outside,'creek'));
  assert.ok(route(outside,{x:-7.5,z:3.5},'creek').length);
  for(const recipe of recipeIds){
    const {stand}=workplace(recipe);
    assert.ok(walkable(stand,true));
    assert.ok(route(spawn('kitchen','entrance'),stand,true).length);
    assert.ok(route(stand,{x:0,z:3},true).length);
    for(const dest of cookingStations){
      const path=route(stand,{x:dest.x,z:-1},true);
      assert.ok(path.length&&path.every(p=>walkable(p,true)));
    }
  }
});

test('every recipe has fans, unique buyers favor products without changing demand or paying early',()=>{
  for(const npc of ids)assert.equal(new Set(tastes[npc]).size,2);
  for(const id of recipeIds)assert.ok(fans(id).length>=2);
  let s=collect(sleep(cook(cook(cook(base(),'cake'),'cake'),'cake')));
  const first=stock(s.business,'cake')[0];
  s=operate(s,{list:'cake',qty:3,rate:90,first:first.jobId});
  const buyers=customers(s.business,s.day);
  assert.equal(new Set(buyers.map(b=>b.npc)).size,3);
  assert.equal(buyers.filter(b=>b.favorite).length,2);
  for(const npc of ids)assert.equal(s.bonds[npc].score,0);
  const next=reload(sleep(reload(s)));
  for(const npc of ids)assert.equal(next.bonds[npc].score,Number(fans('cake').includes(npc)));
  assert.equal(next.coins,s.coins+3*price(first,90));
  assert.deepEqual(sleep(next).bonds,next.bonds);
});

test('a removed listing pays no affinity, favorite sale caps at 100 and rotates the matching buyer',()=>{
  let s=collect(sleep(cook(base(),'soup')));
  const first=stock(s.business,'soup')[0].jobId;
  s=operate(s,{list:'soup',qty:1,rate:120,first});
  const npc=customers(s.business,s.day)[0].npc;
  assert.ok(fans('soup').includes(npc));
  assert.notEqual(customers(s.business,s.day+1)[0].npc,npc);
  s.bonds[npc].score=99;
  assert.equal(sleep(operate(s,{remove:first})).bonds[npc].score,99);
  assert.equal(sleep(s).bonds[npc].score,100);
  s.bonds[npc].score=100;
  assert.equal(sleep(s).bonds[npc].score,100);
});

function sleep(state: ReturnType<typeof createNewGameState>) {
  return advanceToNextDay({ ...state, screen: 'PLAYING' });
}

test('charges a level 3 hoe by the actual untilled footprint and matches tutorial guidance', () => {
  const s = createNewGameState();
  s.screen = 'PLAYING';
  s.activeTool = 'HOE';
  s.tools.hoe = 3;
  s.energy = 1;
  s.plots = s.plots.map(p => ({...p, cropId: null, tilled: p.index !== 7}));
  assert.equal(tip(s).step, 'hoe');
  const one = workArea(s, 'garden', 7).next;
  assert.equal(one.plots[7].tilled, true);
  assert.equal(one.energy, 0);
  assert.equal(workArea(one, 'garden', 7).next, one);
  s.plots[8].tilled = false;
  assert.equal(workArea(s, 'garden', 7).next, s);
  s.energy = 2;
  const wide = workArea(s, 'garden', 7).next;
  assert.equal(wide.energy, 0);
  assert.ok(wide.plots[7].tilled && wide.plots[8].tilled);
  s.tools.hoe = 2;
  assert.equal(workArea(s, 'garden', 7).next.energy, 1);
});
