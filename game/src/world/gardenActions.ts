import {soundFX} from '../game/sound';
import * as T from 'three';
import type { PlotActionEffect, PlotTile } from '../game/types';
import { bunny, center, farmer, pickedCrop, release } from './models';

const smooth=T.MathUtils.smoothstep;
const pulse=(t:number,a:number,b:number,c:number,d:number)=>smooth(t,a,b)*(1-smooth(t,c,d));
const arc=(t:number)=>4*t*(1-t);
const durations={hoe:1.04,plant:1.18,water:1.46,harvest:1.36};
type Kind=keyof typeof durations;

// One short pose per successful command, with an impact on every affected tile.
// A newer command interrupts the pose, never the simulation or the save.
export function gardenActions(player:ReturnType<typeof farmer>,mochi:ReturnType<typeof bunny>){
  const group=new T.Group();
  const particles=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshBasicMaterial({toneMapped:false}),9*32);
  particles.layers.set(1);
  particles.frustumCulled=false;
  // Prime the coloured particle shader on the first render, below the lawn.
  particles.setColorAt(0,new T.Color());
  particles.setMatrixAt(0,new T.Matrix4().makeTranslation(0,-20,0));
  particles.count=0;
  group.add(particles);
  const point=new T.Object3D(), color=new T.Color(), start=new T.Vector3();
  const fruit=new Map<string,T.Group>();
  let picked:T.Group|undefined;
  let warming=false;
  let elapsed=0;
  const golden=new Set<number>();
  let kind:Kind|undefined;
  let targets:PlotTile[]=[];
  const {grip,tools}=player;
  function reset(){
    player.emote();
    grip.rotation.set(0,0,0);
    grip.position.set(.08,.95,.54);
    player.followHands();
    tools.can.visible=true;
    tools.pouch.visible=tools.hoe.visible=false;
    mochi.hop.position.y=0;
    if(picked)picked.visible=false;
    picked=undefined;
    particles.count=0;
    kind=undefined;
  }
  function prepare(plots:PlotTile[]){
    warming=true;
    particles.count=1;
    for(const {cropId,zone} of plots){
      if(zone!==1 || !cropId || fruit.has(cropId))continue;
      const model=pickedCrop(cropId);
      model.position.y=-20;
      model.children.forEach(m=>m.frustumCulled=false);
      fruit.set(cropId,model);
      group.add(model);
    }
  }
  function finishWarmup(){
    if(!warming)return;
    warming=false;
    if(kind)return;
    particles.count=0;
    fruit.forEach(model=>{model.visible=false});
  }
  function begin(events:PlotActionEffect[],plots:PlotTile[]){
    const event=events.filter(e=>!e.automatic && plots[e.plotIndex]?.zone===1).at(-1);
    if(!event || event.kind==='fertilizer')return;
    reset();
    targets=events.filter(e=>e.kind===event.kind && !e.automatic)
      .map(e=>plots[e.plotIndex]).filter(p=>p?.zone===1);
    if(!targets.length)return;
    golden.clear();
    for(const e of events)if(e.golden)golden.add(e.plotIndex);
    kind=event.kind;
    elapsed=0;
    if(kind==='harvest' && event.cropId){
      if(!fruit.has(event.cropId)){
        const model=pickedCrop(event.cropId);
        fruit.set(event.cropId,model);
        group.add(model);
      }
      picked=fruit.get(event.cropId);
    }
  }
  function dot(x:number,y:number,z:number,r:number,tint:string,stretch=1){
    if(r<=0 || particles.count>=particles.instanceMatrix.count)return;
    point.position.set(x,y,z);
    point.scale.set(r,r*stretch,r);
    point.updateMatrix();
    const i=particles.count++;
    particles.setMatrixAt(i,point.matrix);
    particles.setColorAt(i,color.set(tint));
  }
  function frame(delta:number,mobile:boolean,ears:(T.Object3D|null)[]){
    if(!kind)return;
    // Limit time lost to compiling the first frame of a newly planted crop.
    const previous=elapsed/durations[kind];
    elapsed+=Math.min(delta,.06);
    const t=elapsed/durations[kind];
    if(t>=1){reset();return;}
    const ready=pulse(t,0,.19,.78,1);
    const work=pulse(t,.18,.39,.61,.86);
    const lift=pulse(t,.07,.21,.23,.39);
    const strike=pulse(t,.23,.39,.46,.76);
    const hoe=kind==='hoe', plant=kind==='plant', water=kind==='water';
    const lean=hoe?.22*strike-.072*lift:plant?.14*work:water?.09*work:.23*lift-.07*work;
    // Look down before contact, soften on the pour and beam as the crop comes up.
    const reveal=kind==='harvest'?pulse(t,.26,.46,.71,.95):0;
    if(hoe)player.emote(.34*lift+.91*strike,0,ready,0);
    else if(plant)player.emote(.32*work,.58*pulse(t,.49,.69,.77,.97),work,0);
    else if(water)player.emote(0,.47*work,.62*ready,.77*work);
    else player.emote(.7*lift,reveal,lift,0);
    player.hairTips.rotation.x+=.16*lean;
    player.hairTips.rotation.z-=.22*lean;
    player.torso.rotation.y=.21*ready;
    player.torso.rotation.z-=lean;
    player.torso.rotation.x=lean*.54;
    player.neck.rotation.x+=.092*ready+.19*lean-.183*reveal;
    player.neck.rotation.y-=.29*ready+.245*reveal;
    player.neck.rotation.z+=.093*reveal+(water?.059*work:0);
    grip.position.x=.08+.045*ready;
    grip.position.y=.95+(hoe?.12*lift-.10*strike:plant?.095*work:water?.215*work:.145*work-.14*lift);
    grip.position.z=.54+.14*ready;
    grip.rotation.z=hoe?.78*lift-.36*strike:plant?-.63*work+.105*work*Math.sin(30*t):water?-.72*work:.08*work;
    player.followHands();
    tools.can.visible=water || t<.035 || t>.945;
    tools.hoe.visible=!tools.can.visible && hoe;
    tools.pouch.visible=!tools.can.visible && plant;

    // Mochi reacts after the anticipation, with two beats on a good harvest.
    const alert=pulse(t,.12,.33,.69,.98);
    const jump=(a:number,b:number)=>arc(T.MathUtils.clamp((t-a)/(b-a),0,1));
    const bounce=hoe?.155*jump(.39,.67):plant?0:water?.09*jump(.41,.69):.32*jump(.29,.57)+.19*jump(.59,.84);
    for(const beat of hoe?[.39]:plant?[]:water?[.41]:[.29,.59]){
      if(previous<beat && t>=beat)soundFX.hop();
    }
    mochi.hop.position.y=bounce;
    mochi.neck.rotation.y+=.38*alert;
    mochi.neck.rotation.z+=plant?-.29*alert:water?.17*alert*Math.sin(26*t):.12*alert;
    mochi.neck.rotation.x+=plant?.22*alert+.058*alert*Math.sin(31*t):-.16*alert;
    mochi.torso.scale.y+=bounce*.26-.093*(hoe?lift:plant?alert:jump(.19,.31));
    if(water)mochi.lids.scale.y*=1-.91*pulse(t,.39,.46,.57,.63);
    ears.forEach((ear,i)=>{
      if(ear)ear.rotation.z+=(i?1:-1)*(hoe?.57*alert:plant?(i?.54:-.19)*alert:water?.32*alert*Math.sin(t*31):bounce*2);
    });

    particles.count=0;
    grip.localToWorld(start.set(water?1.04:plant?.27:0,water?.11:plant?.23:-.11,water?.17:plant?.18:.109));
    const [tx,tz]=center(targets[targets.length-1],mobile);
    if(picked){
      const u=smooth(t,.09,.54);
      picked.visible=t<.92;
      const size=(mobile?.39:.53)*(1-smooth(t,.72,.92));
      picked.scale.setScalar(size);
      picked.position.set(T.MathUtils.lerp(tx,start.x,u),
        T.MathUtils.lerp(.07,start.y-.4*size,u)+arc(u)*1.01,T.MathUtils.lerp(tz,start.z,u));
      picked.rotation.z=.36*Math.sin(Math.PI*2*u);
    }
    for(const tile of targets){
      const [x,z]=center(tile,mobile);
      if(kind==='harvest' && golden.has(tile.index)){
        const size=.055*pulse(t,.05,.25,.45,.78);
        for(let j=0;j<10;j++){
          const angle=j*.628+2*t;
          dot(x+.64*Math.cos(angle),.51+t*1.8,z+.64*Math.sin(angle),size,'#ffce39',2.6);
        }
      }
      if(water || plant){
        const n=water?22:6;
        for(let j=0;j<n;j++){
          const v=(t-.2-j/n*.38)/.30;
          if(v<0 || v>1)continue;
          const a=j*2.4;
          dot(T.MathUtils.lerp(start.x,x+.32*Math.cos(a),v),
            T.MathUtils.lerp(start.y,.34,v)+arc(v)*(water?.37:.69),
            T.MathUtils.lerp(start.z,z+.32*Math.sin(a),v),
            (water?.047:.064)*Math.min(1,arc(v)*4),water?(j%3?'#72dafa':'#e2ffff'):'#ffce66',water?1.55:1.18);
        }
      }
      for(let j=0;j<10;j++){
        const u=(t-(hoe?.36:plant||water?.49:.12)-j*.014)/.29;
        if(u<0 || u>1)continue;
        const a=j*2.4,r=(.14+u*.54)*(mobile?.76:1);
        dot(x+r*Math.cos(a),.33+arc(u)*(.27+.16*Math.cos(3*j)),z+r*Math.sin(a),
          (hoe?.097:.058)*(1-u),hoe?(j%2?'#945634':'#da9756'):water?'#a4ecff':'#ffdf72');
      }
    }
    particles.instanceMatrix.needsUpdate=true;
    if(particles.instanceColor)particles.instanceColor.needsUpdate=true;
  }
  function dispose(){
    particles.geometry.dispose();
    particles.material.dispose();
    particles.dispose();
    fruit.forEach(release);
  }
  return {group,begin,frame,dispose,reset,prepare,finishWarmup};
}
