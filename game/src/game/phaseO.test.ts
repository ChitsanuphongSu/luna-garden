import { watchWebGL } from '../components/SceneBoundary';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createNewGameState,advanceToNextDay,migrateSave,getTimePhaseFromEnergy,rollWeather,getAffectedIndices} from './engine';
import {normalizeAvatar,randomAvatar} from './avatar';
import {parseSave,serialize} from './storage';
import {current,jobIds,jobAction,progress,lesson} from './lessons';
import {commitLayout,position} from './layout';
import {doors,walkable,schedule,route,ids,spawn,center,bridges} from './village';
import {offers,trade} from './market';
import {Direction} from '../world/direction';
import type {GameState} from './types';

function reload(s:GameState){
  const saved=parseSave(serialize(s));
  assert.equal(saved.status,'ok');
  return saved.state;
}

test('28 days, 4 seasons, all clock phases, gifts preserved, summary restores without another payout',()=>{
  let s=createNewGameState();
  s.unlockedZones=4;
  s.tools={water:3,hoe:3,basket:3};
  s.pets.pangpond.owned=true;
  s.pets.marmalade.owned=true;
  s.avatar=normalizeAvatar({...randomAvatar('boy'),name:'ภูผา'});
  s.ownedDecors=['white_fence','garden_lantern','mini_pond'];
  s=commitLayout(s,[position('white_fence',9,2),position('garden_lantern',2,7),position('mini_pond',6,7)]);
  assert.equal(s.placements.length,3);
  const original=structuredClone(s);
  const rand=Math.random;
  try{
    for(let i=0;i<28;i++){
      const reverse=['AUTUMN','WINTER'].includes(s.season);
      Math.random=()=>[.01,.17,reverse?.94:.55,reverse?.55:.94][i%4];
      assert.equal(s.day,i+1);
      assert.equal(s.season,['SPRING','SUMMER','AUTUMN','WINTER'][Math.floor(i/7)]);
      assert.equal(s.dayOfSeason,i%7+1);
      assert.equal(rollWeather(s.season),['STARFALL','RAINY','SUNNY','CLOUDY'][i%4]);
      s.screen='PLAYING';
      for(const energy of [40,25,12,2]){
        s.energy=energy;
        s.timePhase=getTimePhaseFromEnergy(energy,40);
        assert.equal(s.timePhase,({40:'MORNING',25:'AFTERNOON',12:'EVENING',2:'NIGHT'})[energy]);
        const restored=reload(s);
        assert.equal(restored.timePhase,s.timePhase);
        assert.deepEqual(restored.placements,original.placements);
      }
      const prev=s;
      s=advanceToNextDay(prev);
      assert.equal(s.weather,prev.tomorrowWeather);
      assert.equal(s.coins,prev.coins+18);
      const restored=reload(s);
      assert.equal(restored.screen,'DAY_SUMMARY');
      assert.equal(restored.coins,s.coins);
      assert.equal(restored.lastDaySummary?.coinsEarnedToday,s.lastDaySummary?.coinsEarnedToday);
      s=restored;
    }
  }finally{Math.random=rand}
  assert.equal(s.season,'SPRING');
  assert.deepEqual(s.avatar,original.avatar);
  assert.deepEqual(s.tools,original.tools);
  assert.equal(getAffectedIndices(8,3,s.plots,4).length,9);
});

test('fertilized watered plots grow twice and roll gold under starfall, locked beds unchanged',()=>{
  const s=createNewGameState();
  s.weather='STARFALL';
  Object.assign(s.plots[7],{watered:true,fertilized:true,growthDays:1});
  const rng=Math.random;
  try{
    Math.random=()=>.01;
    const next=advanceToNextDay({ ...s, screen: 'PLAYING' });
    assert.equal(next.plots[7].growthDays,3);
    assert.equal(next.plots[7].quality,'golden');
    assert.deepEqual(next.plots[23],s.plots[23]);
  }finally{Math.random=rng}
});

test('v1 garden to wardrobe, tutorial and all visits roundtrip',()=>{
  const s=migrateSave({...createNewGameState(),saveVersion:1,lesson:undefined,tutorialStep:1,visited:undefined});
  assert.equal(s.lesson.status,'active');
  for(const d of doors){
    const avatar=normalizeAvatar(randomAvatar());
    const room=reload({...s,avatar,locationId:d.id,lesson:lesson('sell')});
    assert.ok(room.visited.includes(d.id));
    assert.equal(room.locationId,d.id);
    assert.equal(room.lesson.step,'sell');
    assert.deepEqual(room.avatar,avatar);
    const p=spawn('plaza',d.id);
    assert.ok(walkable(p),d.id);
    assert.ok(route(p,center).length,d.id);
  }
});
test('all resident paths at time changes and three stream crossings remain reachable',()=>{
  for(const id of ids){
    let from=center;
    for(const t of ['MORNING','AFTERNOON','EVENING','NIGHT'] as const){
      const plan=schedule(id,t);
      const end=plan.inside?plan.start:plan.end;
      const path=route(from,end);
      assert.ok(path.length,id+t);
      assert.ok(path.every(p=>walkable(p)),id+t);
      from=end;
    }
  }
  for(const z of bridges)assert.ok(route({x:10,z},{x:13,z}).some(p=>p.x===11.5));
});
test('five board tasks survive saving and cannot pay twice, night stock stays sold',()=>{
  let s=createNewGameState();
  s.locationId='plaza';s.screen='PLAYING';s.timePhase='NIGHT';
  for(const id of jobIds)s=jobAction(s,id,'accept',1);
  s=jobAction(s,'basket','find',1);
  s=progress(s,{...s,todayStats:{...s.todayStats,harvestedCount:5}});
  s.harvested={radish:{normal:1,golden:0},strawberry:{normal:2,golden:0},carrot:{normal:4,golden:1}};
  for(const id of jobIds){
    s=reload(jobAction(s,id,'deliver',1));
    assert.ok(current(s,id)?.claimed,id);
    assert.equal(jobAction(s,id,'deliver',1),s);
  }
  const night=offers(s).find(o=>o.key==='night')!;
  const b=reload(trade(s,'night',s.day));
  assert.equal(b.coins,s.coins-night.price);
  assert.equal(trade(b,'night',b.day),b);
});
test('input reset clears keys, pointer, pinned destination and queued action',()=>{
  const input=new Direction();
  input.pointer=8;input.x=1;input.z=-1;input.keys.add('KeyW');input.pin=3;input.use=3;
  input.stop();
  assert.deepEqual([input.pointer,input.x,input.z,input.keys.size,input.pin,input.use],[null,0,0,0,undefined,undefined]);
});

test('reports WebGL creation failure and context loss until the game unmounts', () => {
  const target = new EventTarget();
  let failures = 0;
  const dispose = watchWebGL(target, () => { failures++; });
  target.dispatchEvent(new Event('webglcontextcreationerror'));
  assert.equal(failures, 1);
  target.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(failures, 2);
  dispose();
  target.dispatchEvent(new Event('webglcontextlost'));
  target.dispatchEvent(new Event('webglcontextcreationerror'));
  assert.equal(failures, 2);
});
