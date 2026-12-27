import {position} from '../game/layout';
import {it} from 'node:test';
import assert from 'node:assert/strict';
import {createNewGameState,advanceToNextDay,getAffectedIndices,migrateSave} from '../game/engine';
import {findResident,center,doors,ids,route,walkable,spawn,restoreLocation,socialize,credit,patron,schedule,levels,hearts,favorites} from '../game/village';
import {parseSave,serialize} from '../game/storage';
import {CROPS,DECORATIONS} from '../game/data';
import {bunny,beds,release,gardenDecor} from './models';
import {gardenRoute} from './gardenCollision';
import {remainingDistance} from './WalkGuide';
import {clearStep,dist} from '../game/village';

it('measures the remaining turns from the moving player',()=>{
  const path=[{x:3,z:3},{x:3,z:7}];
  assert.equal(remainingDistance(center,path),7);
  assert.equal(remainingDistance({x:1.5,z:3},path),5.5);
  assert.equal(remainingDistance(center,[]),0);
});

it('clamps garden taps to unlocked fences and leaves clearance at the cottage',()=>{
  const start={x:-1.48,z:1.91};
  assert.deepEqual(gardenRoute(start,{x:-9,z:9},[],1).at(-1),{x:-1.76,z:3.04});
  assert.deepEqual(gardenRoute(start,{x:9,z:9},[],4).at(-1),{x:5.81,z:3.82});
  const cottage=gardenRoute(start,{x:-1,z:-6},[],1).at(-1)!;
  assert.ok(cottage.z>=-.57&&cottage.z<-.56);
});

it('routes around crops and decor then stops outside a blocked footprint',()=>{
  const plot={...createNewGameState().plots[0],cropId:CROPS[0].id,col:0,row:1};
  const decor=[{left:.55,right:1.25,top:.55,bottom:1.45}];
  const start={x:-1,z:1},end={x:2,z:1};
  const path=gardenRoute(start,end,[plot],1,decor);
  assert.deepEqual(path.at(-1),end);
  assert.ok(remainingDistance(start,path)>3);
  path.forEach((p,i)=>assert.ok(clearStep(path[i-1]??start,p,q=>
    dist(q,{x:0,z:1})>=.36&&(q.x<.55||q.x>1.25||q.z<.55||q.z>1.45))));
  const stop=gardenRoute(start,{x:1,z:1},[plot],1,decor).at(-1)!;
  assert.ok(stop.x>1.25&&stop.x<1.26);
});

it('keeps fractional plaza destinations and crosses the river on a bridge',()=>{
  const start={x:9.99,z:4.1},end={x:13.13,z:3.2};
  const path=route(start,end,false,true);
  assert.deepEqual(path.at(-1),end);
  assert.ok(remainingDistance(start,path)>8);
  path.forEach((p,i)=>assert.ok(clearStep(path[i-1]??start,p,q=>walkable(q))));
  assert.deepEqual(route(center,{x:.08,z:3.04},false,true),[{x:.08,z:3.04}]);
});

it('can leave a newly planted crop and follow the creek bridge to shore',()=>{
  const plot={...createNewGameState().plots[0],cropId:CROPS[0].id,col:0,row:1};
  const end={x:1.2,z:1};
  const path=gardenRoute({x:0,z:1},end,[plot],1);
  assert.deepEqual(path.at(-1),end);
  assert.ok(path[0].x>=.36);
  const start={x:-8.2,z:3.47},shore={x:3.6,z:-2.16};
  const creek=route(start,shore,'creek',true);
  assert.deepEqual(creek.at(-1),shore);
  creek.forEach((p,i)=>assert.ok(clearStep(creek[i-1]??start,p,q=>walkable(q,'creek'))));
});

it('finds safe edges of the fountain, creek water and interior floor',()=>{
  const fountain=route(center,{x:0,z:0},false,true).at(-1)!;
  assert.ok(walkable(fountain)&&Math.hypot(fountain.x,fountain.z)<1.81);
  const bank=route({x:-3,z:3.5},{x:-6,z:0},'creek',true).at(-1)!;
  assert.ok(walkable(bank,'creek')&&bank.x===-5.5);
  const inside=route({x:0,z:2.25},{x:7,z:0},true,true).at(-1)!;
  assert.ok(walkable(inside,true)&&inside.x>3.54);
});

it('reaches all thirteen doors from the fountain within ten seconds and restores safe return positions ten times',()=>{
  const state=createNewGameState();
  assert.equal(doors.length,13);
  for(const d of doors){
    const path=route(center,d);
    assert.ok(path.length>0 && path.length*.5/5.55<=10,d.id);
    assert.ok(path.every(p=>walkable(p)),d.id);
    const back=spawn('plaza',d.id);
    assert.ok(walkable(back),d.id);
    assert.ok(route(back,center).length>0,d.id);
    for(let i=0;i<10;i++){
      for(const where of [{locationId:d.id,spawnId:'entrance'},{locationId:d.from,spawnId:d.id}]){
        const loaded=parseSave(serialize({...state,...where}));
        assert.ok(loaded.status==='ok');
        assert.equal(loaded.state.locationId,where.locationId);
        assert.equal(loaded.state.spawnId,where.spawnId);
      }
    }
  }
  assert.deepEqual(restoreLocation('invalid','bad'),{locationId:'plaza',spawnId:'entrance'});
  for(const id of ids){
    for(const time of ['AFTERNOON','EVENING'] as const){
      const {start,end}=schedule(id,time);
      assert.ok(walkable(start)&&walkable(end)&&route(start,end).length,id+' '+time);
    }
    assert.ok(schedule(id,'NIGHT').inside);
  }
});

it('guards daily talk, favourite and ordinary gifts, and unique orders through reload and season changes',()=>{
  const old=createNewGameState();
  let s=migrateSave({...old,bonds:undefined,locationId:undefined});
  const id='shopkeeper',crop=favorites[id];
  assert.equal(s.bonds[id].score,0);
  s.harvested[crop]={normal:2,golden:0};
  s=socialize(s,id);
  s=socialize(s,id,{crop,quality:'normal'});
  assert.equal(s.bonds[id].score,5);
  s=migrateSave(JSON.parse(serialize(s)));
  assert.equal(socialize(s,id),s);
  assert.equal(socialize(s,id,{crop,quality:'normal'}),s);
  assert.equal(s.harvested[crop].normal,1);
  const order=s.orders[0],npc=patron(order);
  const before=s.bonds[npc].score;
  s.bonds=credit(s.bonds,order);
  s=migrateSave(JSON.parse(serialize(s)));
  assert.equal(credit(s.bonds,order)[npc].score,before+5);
  for(let i=0;i<8;i++)s=advanceToNextDay({ ...s, screen: 'PLAYING' });
  assert.notEqual(s.season,old.season);
  assert.equal(s.bonds[npc].score,before+5);
  assert.equal(socialize(s,'may',{crop,quality:'normal'}).bonds.may.score,s.bonds.may.score+2);
  assert.deepEqual(levels.map(hearts),[0,1,2,3,4,5]);
});

it('checks 9/15/20/24 fixed beds, every tool footprint, 160 growth models and all decorations',()=>{
  const state=createNewGameState();
  for(const zone of [1,2,3,4]){
    assert.equal(state.plots.filter(p=>p.zone<=zone).length,[0,9,15,20,24][zone]);
    for(const p of state.plots)for(const level of [1,2,3] as const){
      const cells=getAffectedIndices(p.index,level,state.plots,zone);
      assert.equal(cells.length===0,p.zone>zone);
      for(const i of cells){
        const cell=state.plots[i];
        assert.ok(cell.zone<=zone && Math.abs(cell.row-p.row)<=(level===3?1:0) && Math.abs(cell.col-p.col)<=(level===1?0:1));
      }
    }
  }
  assert.equal(CROPS.length,40);
  for(const c of CROPS)for(const ratio of [0,.25,.65,1]){
    const g=beds([{...state.plots[0],cropId:c.id,growthDays:c.growDays*ratio,tilled:true}],false);
    assert.ok(g.children.length>0);release(g);
  }
  for(const d of DECORATIONS){
    const g=gardenDecor([position(d.id,2,7)],false,4,true);
    assert.ok(g.children.length>0);release(g);
  }
});

import {townHouse} from './townArchitecture';
import {Group,InstancedMesh,Matrix4,Vector3} from 'three';

it('keeps each angled facade on the same doorstep under both lighting presets',()=>{
  const shapes=new Set<string>();
  for(const door of doors){
    if(door.id==='garden'||door.id==='hall')continue;
    for(const night of [false,true]){
      const facade=townHouse(door,night);
      const step=facade.localToWorld(new Vector3(0,0,2.19));
      assert.ok(Math.hypot(step.x-door.x,step.z-door.z)<1e-5,door.id);
      assert.ok(facade.children.length>0);
      facade.traverse(node=>{
        if(node instanceof InstancedMesh)assert.ok(node.instanceMatrix.array.every(Number.isFinite),door.id);
      });
      shapes.add(facade.scale.toArray().join(','));
      release(facade);
    }
  }
  assert.equal(shapes.size,11);
});

it('keeps both floppy ears on Mochi when the scene creates a new companion',()=>{
  for(let i=0;i<3;i++){
    const pet=bunny();
    pet.update(i);
    assert.equal(pet.ears.length,2);
    assert.ok(pet.ears.every(ear=>ear.parent===pet.head && ear.children.length>0));
    assert.ok(pet.ears[0].position.x<0 && pet.ears[1].position.x>0);
    release(pet.base);
  }
});

import {batchFacades,room,village} from './townModels';
import {sightline} from './sightline';
it('builds distinct interiors and finite scenery in both light modes',()=>{
  for(const night of [false,true]){
    const layouts=new Set<string>();
    for(const door of doors.filter(d=>d.id!=='garden')){
      const g=room(door.id,night);
      const layout:number[]=[];
      g.traverse(mesh=>{
        if(!(mesh instanceof InstancedMesh))return;
        const values=mesh.instanceMatrix.array;
        assert.ok(values.every(Number.isFinite),door.id);
        layout.push(mesh.count,Array.from(values).reduce((a,b)=>a+b,0));
      });
      layouts.add(layout.join(','));
      release(g);
    }
    assert.equal(layouts.size,12);
    const plaza=village(night,'SPRING');
    sightline(plaza)(new Vector3(),new Vector3());
    plaza.traverse(mesh=>{
      if(mesh instanceof InstancedMesh)assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    });
    release(plaza);
  }
});

it('guides to residents by day and their own door at night without mixing up names',()=>{
  for(const npc of ids){
    const home=npc==='shopkeeper'?'shop':npc;
    for(const time of ['MORNING','AFTERNOON','EVENING'] as const){
      assert.deepEqual(findResident(npc,time,'garden'),{location:'plaza',target:{npc}});
      const {start,end}=schedule(npc,time);
      for(const p of [start,end])assert.ok(route(center,p).length,npc+' '+time);
    }
    assert.deepEqual(findResident(npc,'NIGHT','plaza'),{location:home,target:home});
    assert.deepEqual(findResident(npc,'NIGHT',home),{location:home,target:{npc}});
  }
});

import {occupation,reaction} from './residentLife';
import {dressedFarmer} from './models';
import {residents} from '../game/residents';
it('animates eight jobs, pauses celebrations in dialogue and never replays a saved bond',()=>{
  const base=createNewGameState().bonds.may;
  const gifted={...base,score:4,gift:1};
  const level={...gifted,score:10};
  assert.equal(reaction(base,gifted),'gift');
  assert.equal(reaction(base,level),'level');
  assert.equal(reaction(level,{...level}),undefined);
  for(const id of ids){
    const rig=dressedFarmer(residents[id][3],true);
    const act=occupation(id,rig);
    const [work,heart]=rig.base.children.slice(-2);
    act(0,.05,false,true,true,false,gifted);
    assert.ok(work.visible && !heart.visible);
    act(1,.05,true,false,false,true,level);
    assert.ok(!work.visible && !heart.visible);
    act(2,.05,false,false,false,true,level);
    assert.ok(heart.visible);
    act(3,3,false,false,false,true,level);
    assert.ok(!heart.visible);
    rig.base.updateMatrixWorld();
    rig.base.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
    release(rig.base);
  }
});

it('leaves space for the player at the fountain and a return route from the stall for every guest',()=>{
  const guests=ids.map(n=>schedule(n,'NIGHT',true));
  for(const [i,p] of guests.entries()){
    assert.ok(walkable(p.start));
    assert.ok(!p.inside);
    assert.equal(findResident(ids[i],'NIGHT','garden',true).location,'plaza');
    for(const q of [center,...guests.slice(0,i).map(v=>v.start)])
      assert.ok(Math.hypot(q.x-p.start.x,q.z-p.start.z)>1.5);
    for(const x of [4,1,2.5]){
      const path=route({x,z:9.5},p.end);
      assert.ok(path.length&&path.every(q=>walkable(q)));
    }
  }
});

import {frameBudget,villageScale} from './frameBudget';
import {compactTown} from './models';
import {localLights} from './sightline';

it('bounds automatic resolution and waits for sustained recovery after a stall',()=>{
  const step=frameBudget();
  const run=(frames:number,dt:number)=>Array.from({length:frames},()=>step(dt)).filter(x=>x!==undefined);
  assert.deepEqual(run(100,1/25),[.85]);
  assert.deepEqual(run(200,1/35),[]);
  assert.deepEqual(run(170,1/60),[]);
  assert.equal(step(2),undefined);
  assert.deepEqual(run(180,1/60),[]);
  assert.deepEqual(run(500,1/60),[1]);
});

it('reduces geometry without dropping flowers, residents, material hooks or lights',()=>{
  assert.match(localLights,/distance\(pointLight.position,geometryPosition\)<pointLight.distance/);
  for(const group of [village(true,'SPRING'),dressedFarmer(undefined,true).base]){
    const parts:InstancedMesh[]=[];
    group.traverseVisible(m=>{if(m instanceof InstancedMesh)parts.push(m)});
    const triangles=()=>parts.reduce((n,m)=>n+m.count*(m.geometry.index??m.geometry.attributes.position).count/3,0);
    const before=triangles();
    const original=parts.map(m=>({count:m.count,material:m.material}));
    compactTown(group);
    assert.ok(triangles()<before*.8);
    parts.forEach((m,i)=>{
      assert.equal(m.count,original[i].count);
      assert.equal(m.material,original[i].material);
      assert.ok(m.parent);
    });
    release(group);
  }
});

it('keeps every instance when splitting village terrain for camera culling',()=>{
  const stats=(compact:boolean)=>{
    const scene=village(true,'SPRING',undefined,undefined,false,compact);
    if(compact)compactTown(scene);
    let count=0,draws=0,triangles=0;
    scene.traverseVisible(m=>{
      if(!(m instanceof InstancedMesh))return;
      count+=m.count;
      draws++;
      triangles+=m.count*(m.geometry.index??m.geometry.attributes.position).count/3;
      m.computeBoundingSphere();
      assert.ok(Number.isFinite(m.boundingSphere?.radius));
    });
    release(scene);
    return {count,draws,triangles};
  };
  const full=stats(false),small=stats(true);
  assert.equal(small.count,full.count);
  assert.ok(small.draws>full.draws && small.draws<full.draws*1.6);
  assert.ok(small.triangles<full.triangles*.7);
});

it('defers canvas resizing until the player stops walking',()=>{
  const step=frameBudget(.9);
  for(let i=0;i<100;i++)assert.equal(step(.05,true),undefined);
  for(let i=0;i<9;i++)assert.equal(step(.05,false),undefined);
  assert.equal(step(.075,false),.9*.85);
});

import {crowd} from './crowd';

it('preserves actor colours and poses across shared draws, culling and emotes',()=>{
  const actors=Object.values(residents).map((data,i)=>{
    const rig=dressedFarmer(data[3],true);
    compactTown(rig.base);
    rig.base.position.set(i,0,i*.5);
    rig.base.rotation.y=i*.14;
    rig.base.scale.setScalar(.62);
    rig.base.updateMatrixWorld(true);
    return rig;
  });
  const roots=actors.map(r=>r.base);
  const local=new Matrix4(),world=new Matrix4();
  function snapshot(groups:Group[],original:boolean){
    const pieces:string[]=[];
    let calls=0;
    for(const root of groups)root.traverseVisible(m=>{
      if(!(m instanceof InstancedMesh)||(!original&&!m.layers.mask))return;
      calls++;
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,local);
        const pose=world.multiplyMatrices(m.matrixWorld,local).elements.map(Math.fround);
        const rgb=m.instanceColor!.array.slice(3*i,3*i+3);
        pieces.push(pose.join(',')+':'+rgb.join(','));
      }
    });
    return {pieces:pieces.sort(),calls};
  }
  const before=snapshot(roots,true);
  const batch=crowd(roots);
  batch.group.updateMatrixWorld(true);
  const after=snapshot([batch.group],false);
  assert.deepEqual(after.pieces,before.pieces);
  assert.ok(after.calls<before.calls/3);
  roots[0].visible=false;
  actors[1].update(1.24);
  actors[1].emote(0,1);
  actors[1].followHands(.6);
  batch.group.updateMatrixWorld(true);
  assert.deepEqual(snapshot([batch.group],false).pieces,snapshot(roots,true).pieces);
  batch.dispose();
  roots.forEach(release);
});

it('keeps tablet resolution stable after rotation and ignores brief dips',()=>{
  assert.equal(villageScale(1024,768,true),.9);
  assert.equal(villageScale(768,1024,true),.9);
  assert.equal(villageScale(390,844,true),1);
  const step=frameBudget(.9);
  for(let i=0;i<39;i++)assert.equal(step(.05),undefined);
  for(let i=0;i<420;i++)assert.equal(step(1/60),undefined);
});

it('reserves desktop headroom and reacts to persistent missed refreshes at high average fps',()=>{
  const desktop=villageScale(1366,768,false);
  assert.ok(desktop>=.89 && desktop<=.91);
  const pacing=frameBudget(desktop);
  const changes=Array.from({length:180},(_,i)=>pacing(i%10===0?1/30:1/60));
  assert.deepEqual(changes.filter(v=>v!==undefined),[desktop*.85]);
});

it('bakes static facades while keeping both rotating groups independent',()=>{
  const scene=compactTown(village(true,'SPRING',undefined,undefined,false,true));
  function count(){
    let draws=0,parts=0;
    scene.traverseVisible(m=>{
      if(m instanceof InstancedMesh){draws++;parts+=m.count}
    });
    return {draws,parts};
  }
  const before=count();
  batchFacades(scene);
  const after=count();
  assert.equal(before.parts,after.parts);
  assert.ok(before.draws-after.draws>90);
  for(const id of ['sails','wheel'])assert.ok(scene.getObjectByName(id)?.children.length);
  sightline(scene)(new Vector3(),new Vector3());
  release(scene);
});
