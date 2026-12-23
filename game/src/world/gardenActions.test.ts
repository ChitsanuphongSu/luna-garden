import {pose,duration,type Gesture} from './fittingMotion';
import {residents} from '../game/residents';
import {randomAvatar,normalizeAvatar} from '../game/avatar';
import {dressedFarmer,companion} from './models';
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
    tick(kind==='water'||kind==='harvest'?40:30);
    assert.ok(player.torso.rotation.y>0);
    const {lips,happy,arches}=player.expression;
    assert.ok(player.lids.position.y<1.804 || kind==='harvest');
    if(kind==='harvest'){
      assert.equal(happy.visible,true);
      assert.ok(lips.scale.x>1 && arches[0].position.y>1.985);
    }else if(kind==='water')assert.ok(lips.scale.x>1);
    else assert.ok(lips.scale.x<1);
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
    assert.equal(lips.scale.x,1);
    assert.equal(happy.visible,false);
    assert.equal(player.lids.visible,true);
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

it('manual input cancels the trip, stops on release and permits auto-walk again',()=>{
  const {player,mochi,plots,dispose}=scene();
  const walk=gardenWalk(player,mochi);
  walk.go(plots[2]);
  for(let i=0;i<15;i++)assert.equal(walk.frame(.016,false),null);
  for(let i=0;i<60;i++)assert.equal(walk.frame(1/60,false,{x:1,z:1},plots),null);
  const stop=player.base.position.clone();
  for(let i=0;i<180;i++)assert.equal(walk.frame(1/60,false),null);
  assert.ok(stop.distanceTo(player.base.position)<.001);
  walk.go(plots[6]);
  const arrived=[];
  for(let i=0;i<150;i++){
    const target=walk.frame(1/60,false);
    if(target!==null)arrived.push(target);
  }
  assert.deepEqual(arrived,[6]);
  dispose();
});

it('analog speed is proportional, diagonals normalized, plants protected',()=>{
  function travel(x:number,z:number){
    const {player,mochi,plots,dispose}=scene();
    const walk=gardenWalk(player,mochi);
    walk.frame(0,false);
    const start=player.base.position.clone();
    for(let i=0;i<10;i++)walk.frame(1/60,false,{x,z},plots);
    const length=start.distanceTo(player.base.position);
    dispose();
    return length;
  }
  assert.ok(Math.abs(travel(1,0)-2*travel(.5,0))<.001);
  assert.ok(Math.abs(travel(1,0)-travel(1,1))<.001);
  const {player,mochi,plots,dispose}=scene();
  const walk=gardenWalk(player,mochi);
  for(let i=0;i<24;i++)walk.frame(1/60,false,{x:0,z:-1},plots);
  for(let i=0;i<80;i++)walk.frame(1/60,false,{x:1,z:0},plots);
  assert.ok(player.base.position.x<center(plots[6],false)[0]-.5);
  dispose();
});

it('keeps appearance attachments independent from the animated tool grip',()=>{
  const rig=farmer({boots:'#ebbebb',cloth:'#8289bb'});
  const {hair,hat,shirt,overalls,shoes,trousers,hands}=rig.parts;
  hat.visible=false;
  rig.update(.5);
  assert.ok(hair.visible && hair.parent===rig.head);
  assert.ok(shirt!==overalls && shirt.parent===overalls.parent);
  assert.equal(hands.parent,rig.grip);
  shoes.forEach((shoe,i)=>assert.ok(shoe!==trousers[i] && shoe.parent===rig.legs[i]));
  release(rig.base);
});

it('adds a rising sparkle only when the harvested tile was golden',()=>{
  const {actions,plots,dots,tick,dispose}=scene();
  actions.begin([{id:1,plotIndex:6,kind:'harvest',cropId:'radish'}],plots);
  tick(26);
  const ordinary=dots.count;
  actions.begin([{id:2,plotIndex:6,kind:'harvest',cropId:'radish',golden:true}],plots);
  tick(26);
  assert.equal(dots.count,ordinary+10);
  dispose();
});

it('builds resident outfits and twenty random looks using the same animated rig',()=>{
  for(const a of [...Object.values(residents).map(r=>r[3]),...Array.from({length:20},randomAvatar)]){
    assert.deepEqual(normalizeAvatar(a),a);
    const actor=dressedFarmer(a);
    actor.update(.75);
    actor.base.updateMatrixWorld();
    assert.equal(actor.parts.hat.children.length===0,a.partIds.hat===3);
    actor.base.traverse(node=>assert.ok(node.matrixWorld.elements.every(Number.isFinite)));
    release(actor.base);
  }
  for(const id of ['pangpond','marmalade'] as const){
    const pet=companion(id);
    pet.update(2);
    release(pet.base);
  }
});

it('restores the selected face immediately if a harvest is interrupted',()=>{
  const {player,plots,actions,tick,dispose}=scene();
  actions.begin([{id:1,plotIndex:6,kind:'harvest',cropId:'radish'}],plots);
  tick(44);
  assert.ok(player.expression.happy.visible);
  actions.reset();
  assert.ok(player.lids.visible && !player.expression.happy.visible);
  assert.equal(player.expression.lips.scale.y,1);
  assert.equal(player.expression.arches[1].rotation.z,0);
  dispose();
});

it('finishes each fitting gesture at rest and waves independently of the other hand',()=>{
  for(const gesture of Object.keys(duration) as Gesture[]){
    const rest=pose(gesture,0);
    assert.deepEqual(pose(gesture,duration[gesture]),rest);
    assert.deepEqual(pose(gesture,10),rest);
    assert.ok(pose(gesture,duration[gesture]/2).smile>0);
  }
  const model=dressedFarmer(randomAvatar(),true);
  model.grip.position.set(0,.615,.084);
  model.followHands();
  const mesh=model.parts.hands.children[0] as InstancedMesh;
  const rest=Array.from(mesh.instanceMatrix.array);
  model.followHands(pose('wave',.41).arm);
  const wave=Array.from(mesh.instanceMatrix.array);
  assert.deepEqual(wave.slice(0,32),rest.slice(0,32));
  assert.ok(wave[45]>rest[45]+.4);
  model.followHands(0);
  assert.deepEqual(Array.from(mesh.instanceMatrix.array),rest);
  release(model.base);
});

it('keeps accessories attached for all hair, hat and body combinations during a wave',()=>{
  for(const body of ['boy','girl'] as const)for(let hair=0;hair<4;hair++)for(let hat=0;hat<4;hat++){
    const avatar=randomAvatar(body);
    avatar.partIds.hair=hair;
    avatar.partIds.hat=hat;
    const style=hat%2?1:2;
    avatar.accessories={glasses:{style,color:1},clip:{style,color:4},scarf:{style,color:3},bag:{style,color:7}};
    const rig=dressedFarmer(avatar,true);
    rig.update(.35);
    rig.followHands(1.5);
    rig.base.updateMatrixWorld(true);
    rig.base.traverse(mesh=>{
      if(mesh instanceof InstancedMesh)assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    });
    release(rig.base);
  }
});

import {slide,clearLine,distance} from './gardenCollision';
import {choose,reachable,type Target} from './gardenInteraction';
import {follow} from './gardenView';

it('moves equally for one second at 30/60 FPS, caps suspended frames and slides along a corner',()=>{
  function run(hz:number){
    const pos={x:-1.48,z:1.91};
    for(let i=0;i<hz;i++)slide(pos,{x:1,z:0},1/hz,[]);
    return pos;
  }
  assert.ok(distance(run(30),run(60))<.001);
  const p=run(60),start={...p};
  slide(p,{x:1,z:0},40,[]);
  assert.ok(distance(p,start)<=.136);
  const edge={x:2.6,z:.12};
  for(let i=0;i<32;i++)slide(edge,{x:1,z:1},1/60,[]);
  assert.ok(edge.x>2.95 && edge.z>.8);
  for(let i=0;i<300;i++)slide(edge,{x:1,z:1},1/60,[]);
  assert.ok(edge.x<=3.06 && edge.z<=2.941);
  assert.ok(!clearLine({x:2.5,z:0},{x:3.2,z:0}));
});

it('resolves a single reachable target by direction, distance and stable ID, with an explicit nearby selection',()=>{
  const p={x:0,z:0};
  const a:Target={id:3,x:0,z:1,name:'A',verb:'เก็บ'};
  const b={...a,id:4};
  const c={...a,id:5,z:-.5};
  assert.equal(choose(p,0,[b,c,a]),a);
  assert.equal(choose(p,0,[a,c,b]),a);
  assert.equal(choose(p,Math.PI,[a,b,c]),c);
  assert.equal(choose(p,0,[a,b,c],5),c);
  assert.equal(choose(p,0,[{...a,z:1.41}],3),undefined);
  assert.equal(reachable({x:2.7,z:0},{...a,x:3.1,z:0}),false);
});

it('halts a pending trip on modal entry and suppresses camera drift with reduced motion',()=>{
  const {player,mochi,plots,dispose}=scene();
  const walk=gardenWalk(player,mochi);
  walk.go(plots[8]);
  walk.frame(.04,false);
  walk.halt();
  const start={...walk.pos};
  for(let i=0;i<120;i++)assert.equal(walk.frame(1/30,false),null);
  assert.deepEqual(walk.pos,start);
  const pan=follow();
  assert.deepEqual(pan({x:3,z:-.5},.05,true,true),{x:0,z:0});
  const offset=pan({x:3,z:-.5},.05,true,false);
  assert.ok(offset.x>0 && offset.x<.68 && offset.z<0);
  dispose();
});

it('allows walking out if a seed is planted directly underfoot',()=>{
  const plots=createNewGameState().plots;
  const tile=plots[6];
  assert.ok(tile.cropId);
  const pos={x:tile.col,z:tile.row};
  for(let i=0;i<16;i++)slide(pos,{x:-1,z:0},1/60,plots);
  assert.ok(pos.x<tile.col-.5);
  for(let i=0;i<16;i++)slide(pos,{x:1,z:0},1/60,plots);
  assert.ok(pos.x<=tile.col-.36);
});

import {CROPS} from '../game/data';
import {auras} from './harvestArt';
import {cropModel} from './models';

it('gives every rare and legendary plant its own mature aura and keeps silhouettes clean',()=>{
  const rare=CROPS.filter(c=>c.rarity==='rare'||c.rarity==='legendary').map(c=>c.id);
  assert.deepEqual(Object.keys(auras).sort(),rare.sort());
  assert.equal(new Set(Object.values(auras).map(a=>a.slice(0,3).join())).size,rare.length);
  for(const c of CROPS){
    for(const [stage,show] of [[0,true],[1,true],[2,true],[3,true],[3,false]] as const){
      const group=cropModel(c.id,stage,{value:1},show);
      let count=0,sparks=0;
      group.traverse(node=>{
        if(!(node instanceof InstancedMesh))return;
        count+=node.count;
        assert.ok(node.instanceMatrix.array.every(Number.isFinite),c.id);
        if(node.material.isMeshBasicMaterial&&!node.material.transparent)sparks+=node.count;
      });
      assert.ok(count>0&&count<100,c.id);
      const lit=show&&stage===3&&rare.includes(c.id);
      assert.equal(sparks,lit?(c.rarity==='legendary'?5:3):0,c.id);
      release(group);
    }
  }
});
