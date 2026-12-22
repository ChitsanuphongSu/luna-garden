import * as T from 'three';
import {Batch,bloom,glow,type dressedFarmer} from './models';
import {hearts,ids,type Bond,type Villager} from '../game/village';

type Rig=ReturnType<typeof dressedFarmer>;
const oak='#99512e',gold='#ffc441',leaf='#6eac42',red='#fa4e57',cream='#ffebbb';
export function reaction(before:Bond,after:Bond){
  if(hearts(after.score)>hearts(before.score))return 'level';
  if(after.gift>before.gift)return 'gift';
  return undefined;
}

// Use local coordinates relative to the character, not the world or camera.
// The moving part has its own pivot so the other hand can hold the work steady.
export function occupation(id:Villager,rig:Rig){
  const still=new Batch(),moving=new Batch(),joy=new Batch();
  const phase=ids.indexOf(id)*1.73;
  switch(id){
    case 'may':
      still.add('pillow','#72bddc',0,.87,.93,1.29,.17,.75);
      for(let i=-2;i<=2;i++)still.add('soft',cream,i*.2,.97,1.12,.11,.03,.045);
      moving.add('tube',cream,0,.18,0,.035,.49,.035);
      moving.add('ball',red,0,.46,0,.16,.16,.16);
      break;
    case 'ruang':
      for(let i=0;i<3;i++)still.add('round',gold,-.22,.77+i*.18,.91,.83-i*.13,.33,.78-i*.12);
      moving.add('bud',gold,0,0,0,.39,.29,.3);
      moving.add('tube',oak,0,0,0,.3,.095,.3,Math.PI/2);
      for(const s of [-1,1])moving.add('bud',cream,s*.1,.18,0,.16,.26,.13,-s*.58);
      break;
    case 'rose':
      still.add('pot','#e39e65',-.14,.77,.96,.75,.69,.66);
      for(let i=-1;i<=1;i++)bloom(still,-.14+i*.29,1.21,.98,i?'#ff4779':'#fff3d2',.27);
      moving.add('tube',leaf,0,.21,0,.055,.57,.05);
      bloom(moving,0,.54,0,'#f7a6e8',.27);
      break;
    case 'muang':
      still.add('pot','#cd5434',0,.77,1.01,1.06,.61,.92);
      still.add('tube',gold,0,1.08,1.01,.98,.048,.86);
      moving.add('tube',oak,0,.28,0,.085,.86,.085,-.46);
      moving.add('bud',cream,.21,.61,0,.14,.21,.13);
      break;
    case 'ton':
      still.add('pot',oak,.06,.22,1.55,.67,.43,.66);
      for(const s of [-1,1])still.add('bud',leaf,.06+s*.16,.54,1.55,.27,.52,.24,-s*.72);
      still.add('tube','#43b7bf',.59,.99,.8,.64,.59,.61);
      still.add('tube','#68d2ce',.37,1.02,1.07,.15,.76,.15,0,1.3,.0);
      for(let i=0;i<3;i++)moving.add('ball','#77e7ff',i*.064,.105*i,0,.074,.119,.073,0,0,0,glow);
      break;
    case 'saithan':
      still.add('tube',oak,.42,1.39,2.14,.072,3.52,.072,0,1.26);
      still.add('tube',cream,.42,1.09,3.81,.019,1.68,.019);
      moving.add('ball',red,0,0,0,.19,.29,.19);
      moving.add('tube',cream,0,.03,0,.2,.076,.2);
      break;
    case 'win':
      still.add('soft',oak,0,.91,.95,1.26,.11,.74);
      for(let j=-2;j<=2;j++)for(let k=0;k<2;k++)moving.add('bud',gold,j*.17,k*.11,0,.15,.28,.14,-j*.26);
      break;
    case 'shopkeeper':
      still.add('soft',oak,0,.77,.94,1.35,.34,.76);
      for(let i=-1;i<=1;i++)still.add('ball',i?red:gold,i*.39,1,.96,.39,.39,.39);
      moving.add('ball',red,0,0,0,.42,.44,.4);
      moving.add('blade',leaf,.09,.26,0,.18,.25,.11,-.69);
  }
  for(const s of [-1,1])joy.add('round',red,.145*s,0,0,.42,.43,.22,0,0,0,glow);
  joy.add('tip',red,0,-.25,0,.68,.52,.23,Math.PI,0,0,glow);
  const tools=still.build(),part=moving.build(),heart=joy.build();
  tools.add(part);
  rig.base.add(tools,heart);
  for(const group of [tools,heart])group.traverse(o=>{o.layers.set(1);o.castShadow=false});
  heart.visible=tools.visible=false;
  let last:Bond|undefined,remaining=0,level=false,working=false;
  return (t:number,dt:number,paused:boolean,reduced:boolean,available:boolean,waterside:boolean,bond:Bond)=>{
    const event=last && last!==bond?reaction(last,bond):undefined;
    last=bond;
    if(event){level=event==='level';remaining=level?2.45:1.72}
    if(!paused && remaining>0){
      remaining=Math.max(0,remaining-dt);
      if(!remaining)rig.followHands();
    }
    const u=reduced?phase:t+phase,beat=Math.sin(u*3);
    const active=available && remaining===0 && (reduced || u%9<6.8);
    if(working && !active){
      rig.grip.position.set(.08,.95,.54);
      rig.followHands();
    }
    working=tools.visible=active;
    heart.visible=remaining>0 && !paused;
    if(heart.visible){
      const pulse=reduced?0:Math.abs(Math.sin(remaining*5));
      const lift=Math.min(1,remaining*4);
      heart.rotation.set(-.76,-rig.base.rotation.y,0,'YXZ');
      heart.position.set(0,4.12+.26*pulse,0);
      heart.scale.setScalar((level?1.55:1)*lift);
      rig.base.position.y+=pulse*lift*(level?.24:.096);
      rig.emote(0,1);
      rig.followHands(reduced?0:lift*(1.84+.32*pulse));
    }else if(active){
      rig.emote(.24,0,.56);
      rig.neck.rotation.x+=.16+.055*beat;
      rig.torso.rotation.z+=.046*Math.sin(u*2);
      const motion=id==='muang'?.55:id==='may'?.43:.22;
      rig.grip.position.y=.95+motion*.23*beat;
      rig.grip.position.z=.54+motion*.23*(1+Math.cos(u*3));
      rig.followHands(.54+.36*beat);
      tools.position.set(0,0,0);
      tools.scale.setScalar(1);
      switch(id){
        case 'may':part.position.set(.29*Math.cos(u),1.08+.17*beat,1.08);break;
        case 'ruang':part.position.set(.58+.31*Math.sin(u*2),1.58+.21*beat,.74+.26*Math.cos(u));break;
        case 'rose':part.position.set(.32+.23*beat,1.08+.19*beat,1.19);part.rotation.z=-.36*beat;break;
        case 'muang':part.position.set(.26*beat,1.12,1.01+.23*Math.cos(u*3));break;
        case 'ton':part.position.set(.29,.91-(u*1.37%1)*.43,1.46);break;
        case 'saithan':
          if(!waterside){tools.scale.setScalar(.45);tools.position.y=.53}
          part.position.set(.42,.29+.085*beat,3.81);break;
        case 'win':part.position.set(0,1.11+.32*Math.abs(beat),1);break;
        case 'shopkeeper':part.position.set(.42+.23*beat,1.38+.18*beat,.92);break;
      }
    }
    return heart.visible;
  };
}
