import assert from 'node:assert/strict';
import { it } from 'node:test';
import { InstancedMesh } from 'three';
import { createNewGameState } from '../game/engine';
import { farmer, bunny, release } from './models';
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
