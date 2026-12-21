import assert from 'node:assert/strict';
import { it } from 'node:test';
import { InstancedMesh } from 'three';
import { createNewGameState } from '../game/engine';
import { farmer, bunny, release } from './models';
import { gardenWalk } from './gardenWalk';
import { center } from './models';
import { gardenActions } from './gardenActions';

function scene(){
  const player=farmer(), mochi=bunny(), plots=createNewGameState().plots;
  const actions=gardenActions(player,mochi);
  const dots=actions.group.children[0] as InstancedMesh;
  function tick(frames:number){
    for(let i=0;i<frames;i++){
      player.update(i/60);
      mochi.update(i/60);
      actions.frame(1/60,false,[]);
    }
  }
  function dispose(){
    actions.dispose();
    release(player.base);
    release(mochi.base);
  }
  return {player,mochi,plots,actions,dots,tick,dispose};
}

for(const kind of ['hoe','plant','water','harvest'] as const){
  it(kind+' animates both characters then returns to idle without editing plots',()=>{
    const {player,mochi,plots,actions,dots,tick,dispose}=scene();
    const before=JSON.stringify(plots);
    actions.begin([{id:1,plotIndex:6,kind,cropId:'radish'}],plots);
    tick(kind==='water'?40:30);
    assert.ok(player.torso.rotation.y>0);
    assert.ok(mochi.neck.rotation.y>.28);
    assert.equal(player.tools.can.visible,kind==='water');
    assert.equal(player.tools.pouch.visible,kind==='plant');
    assert.equal(player.tools.hoe.visible,kind==='hoe');
    if(kind==='harvest'){
      assert.ok(mochi.hop.position.y>0);
      assert.ok(actions.group.children[1].visible);
    }else assert.ok(dots.count>0);
    tick(100);
    assert.equal(dots.count,0);
    assert.equal(mochi.hop.position.y,0);
    assert.equal(player.torso.rotation.y,0);
    assert.ok(player.tools.can.visible);
    assert.equal(JSON.stringify(plots),before);
    dispose();
  });
}

it('ignores automatic watering and interrupts a harvest for a multi-tile hoe',()=>{
  const {player,plots,actions,dots,tick,dispose}=scene();
  actions.begin([{id:1,plotIndex:0,kind:'water',automatic:true}],plots);
  tick(30);
  assert.equal(player.torso.rotation.y,0);
  actions.begin([{id:2,plotIndex:6,kind:'harvest',cropId:'radish'}],plots);
  tick(20);
  actions.begin([0,1,2].map(plotIndex=>({id:3+plotIndex,plotIndex,kind:'hoe'})),plots);
  tick(32);
  assert.equal(actions.group.children[1].visible,false);
  assert.equal(dots.count,30);
  dispose();
});


for(const mobile of [false,true]){
  it('walks to every visible plot once with Mochi following '+(mobile?'portrait':'landscape'),()=>{
    const {player,mochi,plots,dispose}=scene();
    const walk=gardenWalk(player,mochi);
    walk.frame(0,mobile);
    const start=player.base.position.clone();
    const pet=mochi.base.position.clone();
    for(const plot of plots.filter(p=>p.zone===1)){
      walk.go(plot);
      assert.equal(walk.frame(.016,mobile),null);
      const hits:number[]=[];
      for(let step=0;step<120;step++){
        const target=walk.frame(1/60,mobile);
        if(target!==null)hits.push(target);
      }
      assert.deepEqual(hits,[plot.index]);
      const [x,z]=center(plot,mobile);
      const distance=Math.hypot(player.base.position.x-x,player.base.position.z-z);
      assert.ok(distance>.75 && distance<1.78);
      assert.ok(mochi.base.position.distanceTo(player.base.position)<1.8);
      assert.ok(mochi.base.position.distanceTo(pet)>.3);
    }
    for(let i=0;i<300;i++)assert.equal(walk.frame(1/60,mobile),null);
    assert.ok(player.base.position.distanceTo(start)<.01);
    assert.ok(mochi.base.position.distanceTo(pet)<.01);
    dispose();
  });
}

it('replaces a pending destination, survives resize and cancels without acting',()=>{
  const {player,mochi,plots,dispose}=scene();
  const walk=gardenWalk(player,mochi);
  walk.go(plots[2]);
  for(let i=0;i<20;i++)assert.equal(walk.frame(.016,false),null);
  walk.go(plots[14]);
  const hits=[];
  for(let i=0;i<155;i++){
    const index=walk.frame(1/60,i>8);
    if(index!==null)hits.push(index);
  }
  assert.deepEqual(hits,[14]);
  walk.go(plots[0]);
  walk.frame(.05,true);
  walk.cancel();
  for(let i=0;i<180;i++)assert.equal(walk.frame(1/60,true),null);
  dispose();
});
