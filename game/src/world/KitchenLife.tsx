import {useEffect,useMemo} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {Batch,dressedFarmer,release} from './models';
import type {Recipe} from '../game/business';
import {dishColors} from './creekModels';
import {workplace} from './kitchen';

const dark='#633336',copper='#cc6734',cream='#fff3c9',wood='#995635';
export function utensils(id:Recipe){
  const dish=new Batch(),tool=new Batch(),food=new Batch(),tint=dishColors[id];
  const simmer=id==='soup'||id==='jam';
  if(simmer||id==='fish'){
    const pan=id==='fish';
    dish.add('pot',pan?dark:copper,0,.2,0,1.03,pan?.17:.29,.93);
    dish.add('tube',pan?'#4c3536':tint,0,pan?.29:.34,0,.88,.055,.86);
    for(const sign of [-1,1])dish.add('soft',wood,sign*.54,.31,0,.24,.12,.14);
    if(pan){
      food.add('ball','#efa964',0,0,0,.67,.19,.32);
      food.add('bud','#f2c074',.34,0,0,.23,.11,.28);
      for(const x of [-.15,0,.15])food.add('soft',cream,x,.09,0,.048,.025,.22,0,0,.3);
      tool.add('soft','#bfc3bf',0,0,0,.35,.08,.33);
    }else{
      for(let i=0;i<8;i++)food.add('ball',i%2?cream:id==='jam'?'#ff8084':'#79ac48',.28*Math.sin(i),0,.28*Math.cos(i),.12,.07,.1);
      tool.add('round',wood,0,0,0,.16,.22,.17);
    }
    tool.add('tube',wood,0,.5,0,.07,1,.07);
  }else if(id==='cake'||id==='bread'){
    tool.add('soft',dark,0,0,0,1.07,.08,.66);
    tool.add('soft',wood,-.68,0,0,.54,.1,.13);
    if(id==='bread'){
      for(let i=-1;i<=1;i++)food.add('pillow',i?'#d77e2b':'#efa445',i*.25,.17,0,.39,.35,.48);
      for(let i=-1;i<=1;i++)food.add('soft',cream,i*.23,.336,0,.05,.025,.3,0,0,.27);
    }else for(const side of [-1,1]){
      food.add('pot','#a34c56',side*.25,.13,0,.41,.24,.41);
      food.add('ball','#ffb649',side*.25,.26,0,.44,.24,.44);
      food.add('bud','#94b745',side*.25,.42,0,.13,.19,.11,.6);
    }
  }else if(id==='flour'){
    dish.add('pot','#87756b',0,.2,0,.9,.39,.85);
    dish.add('tube',cream,0,.41,0,.79,.04,.79);
    tool.add('tube','#b3a295',0,0,0,.86,.2,.84);
    tool.add('tube',wood,.28,.24,0,.11,.42,.11);
    for(let i=-1;i<=1;i++)food.add('ball',cream,i*.17,0,.35,.29,.21,.28);
  }else{
    dish.add('pot','#e29e36',0,.25,0,.68,.47,.66);
    dish.add('tube',cream,0,.47,0,.67,.08,.67);
    dish.add('tube',tint,0,.52,0,.55,.06,.55);
    tool.add('tube',wood,0,.35,0,.065,.74,.065);
    for(let i=0;i<4;i++)tool.add('tube',tint,0,i*.062,0,.24,.044,.23);
    food.add('tube',tint,0,.5,0,.041,1,.041);
  }
  const base=dish.build(),moving=tool.build(),product=food.build();
  const group=new T.Group();
  group.add(base,moving,product);
  return {group,moving,product};
}

export type CookMotion={remaining:number;recipe?:Recipe;approach:boolean};
export function KitchenLife({farmer,cooking,reduced}:{farmer:ReturnType<typeof dressedFarmer>;cooking:CookMotion;reduced:boolean}){
  const models=useMemo(()=>Object.fromEntries((Object.keys(dishColors) as Recipe[]).map(id=>[id,utensils(id)])) as Record<Recipe,ReturnType<typeof utensils>>,[]);
  const rig=useMemo(()=>{
    const root=new T.Group();
    for(const [key,model] of Object.entries(models)){
      const id=key as Recipe;
      model.group.visible=false;
      const {work}=workplace(id);
      model.group.position.set(work.x,1.24,work.z-.1);
      root.add(model.group);
    }
    const steam=new T.Group();
    for(let i=0;i<7;i++){
      const b=new Batch();
      b.add('ball','#fff6da',0,0,0,1,1,1);
      steam.add(b.build());
    }
    root.add(steam);
    return {root,steam,up:new T.Vector3(0,1,0),hand:new T.Vector3(),active:false};
  },[models]);
  useEffect(()=>()=>release(rig.root),[rig]);
  function relax(){
    farmer.grip.position.set(.08,.95,.54);
    farmer.torso.rotation.x=0;
    farmer.followHands();
  }
  useEffect(()=>()=>relax(),[farmer]);
  useFrame(()=>{
    const id=cooking.recipe;
    const active=!!id&&cooking.remaining>0;
    rig.root.visible=active;
    if(!id||!active){
      if(rig.active)relax();
      rig.active=false;
      return;
    }
    rig.active=true;
    for(const [k,model] of Object.entries(models))model.group.visible=k===id;
    const {moving,product,group}=models[id];
    const u=reduced?.62:1-cooking.remaining/3.4;
    const a=u*Math.PI*5,beat=Math.sin(a),c=Math.cos(a);
    const bake=id==='bread'||id==='cake';
    const push=T.MathUtils.smoothstep(u,.15,.47)-T.MathUtils.smoothstep(u,.68,.95);
    farmer.grip.position.set(.13*beat,(id==='soup'||id==='jam'?2.05:1.67)+.12*c,1.08+.18*(bake?push:beat));
    farmer.torso.rotation.x=.09+(bake?.13*push:.045*c);
    farmer.neck.rotation.x+=.17;
    farmer.followHands();
    farmer.emote(.18,u>.8?1:0,.44);
    if(bake){
      moving.position.set(-.24*(1-push),.025,.73-.84*push);
      product.position.copy(moving.position);
      product.scale.y=.5+.5*T.MathUtils.smoothstep(u,.24,.69);
    }else if(id==='flour'){
      moving.position.y=.54;
      moving.rotation.y=a;
      product.position.y=.15;
      product.scale.setScalar(.27+.7*u);
    }else if(id==='honey'){
      const lift=.05+.62*(1-c)*.5;
      moving.position.set(0,.52+lift,0);
      moving.rotation.z=.48;
      product.position.y=.52;
      product.scale.y=lift;
    }else{
      const flip=id==='fish'?T.MathUtils.smoothstep(u,.3,.7):0;
      const toss=4*flip*(1-flip);
      moving.position.set(.21*beat,id==='fish'?.34+.3*toss:.37+(id==='jam'?.18*(1-c):0),.19*c);
      farmer.grip.localToWorld(rig.hand.set(-.605,0,.058));
      group.worldToLocal(rig.hand).sub(moving.position);
      moving.scale.y=rig.hand.length()+.05;
      moving.quaternion.setFromUnitVectors(rig.up,rig.hand.normalize());
      product.position.y=id==='fish'?.4+toss*.86:.38;
      product.rotation.set(Math.PI*2*flip,id==='fish'?0:a,0);
    }
    rig.steam.visible=!reduced&&id!=='honey';
    rig.steam.position.copy(group.position);
    rig.steam.children.forEach((m,i)=>{
      const t=(u*2.8+i/7)%1;
      m.position.set(.33*Math.sin(i+a*.27),.45+t*(id==='flour'?.43:1.19),.24*Math.cos(i*5));
      m.scale.setScalar((id==='flour'?.07:.12)*Math.sin(Math.PI*t));
    });
  });
  return <><primitive object={rig.root}/><pointLight position={[0,1.7,-1.36]} color="#ff862d" distance={3.4} intensity={4}/></>;
}
