import {useReducedMotion} from '../game/preferences';
import {backdrop} from './storySets';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {useEffect,useMemo,useRef} from 'react';
import {MathUtils} from 'three';
import {residents} from '../game/residents';
import type {Shot} from '../game/storyDirection';
import {Batch,bloom,bunny,dressedFarmer,glow,lantern,release} from './models';

function setPiece(night:boolean,venue:string){
  const b=new Batch();
  b.add('tube',night?'#576582':'#a8c56d',0,-.24,0,13,.48,10);
  backdrop(b,venue,night);
  if(!['garden','ton','rose','ruang'].includes(venue))return b.build();
  for(let i=0;i<20;i++){
    const x=(i-9.5)*.52,z=-1.6+.36*Math.sin(i*4);
    b.add('ball',night?'#546294':i%2?'#639764':'#8cae5b',x,.32,z,1.23,1.33+.5*Math.sin(i),1.18);
    bloom(b,x,.71,z+.52,i%2?'#ff95ac':'#fff3bd',.16);
    if(i===3||i===16){
      b.add('tube','#915038',x,.81,z,.12,1.62,.12);
      lantern(b,x,1.61,z,night);
    }
    b.add('ball','#fffbc5',x,1.2+1.05*Math.sin(i*33),z+.36,.05,.05,.05,0,0,0,glow);
  }
  for(const side of [-1,1])for(let i=0;i<7;i++)
    bloom(b,side*(1.93+i*.3),.16,1+.3*Math.cos(i*4),i%2?'#ffa184':'#ffef98',.16);
  return b.build();
}
function Actors({shot,reduced}:{shot:Shot;reduced:boolean}){
  const invalidate=useThree(s=>s.invalidate);
  useEffect(()=>{invalidate()},[shot,invalidate]);
  const {partner,speaker,mood,night}=shot;
  const pet=useMemo(()=>{
    const rig=bunny(true);
    const scarf=new Batch();
    scarf.add('round','#e07746',0,.49,0,.68,.17,.68);
    scarf.add('round','#ffb769',-.21,.465,.23,.14,.14,.14);
    scarf.add('soft','#ec8749',-.25,.347,.24,.117,.242,.057,-.23);
    const cloth=scarf.build();
    cloth.position.y=-.15;
    rig.torso.add(cloth);
    const letter=new Batch();
    letter.add('soft','#ffdba9',0,.23,.345,.41,.26,.04,-.11);
    for(const side of [-1,1])letter.add('soft','#c88956',.09*side,.292-side*.01,.37,.221,.011,.014,side*.53-.11);
    letter.add('round','#c34b49',0,.23,.38,.083,.081,.025);
    const envelope=letter.build();
    envelope.position.y=-.15;
    rig.torso.add(envelope);
    return {...rig,cloth,envelope};
  },[]);
  const friend=useMemo(()=>{
    const actor=dressedFarmer(residents[partner][3],true);
    actor.tools.can.visible=false;
    return actor;
  },[partner]);
  const player=useMemo(()=>{
    const p=dressedFarmer(shot.avatar??undefined,true);
    p.tools.can.visible=false;
    return p;
  },[shot.avatar]);
  useEffect(()=>()=>release(player.base),[player]);
  const scenery=useMemo(()=>setPiece(night,shot.venue),[night,shot.venue]);
  useEffect(()=>()=>release(friend.base),[friend]);
  useEffect(()=>()=>release(pet.base),[pet]);
  useEffect(()=>()=>release(scenery),[scenery]);
  const time=useRef({beat:'',elapsed:0,x:0,zoom:1});
  useFrame(({camera,size},dt)=>{
    const m=time.current;
    if(shot.beat!==m.beat){m.elapsed=0;m.beat=shot.beat}
    m.elapsed+=Math.min(.06,dt);
    const t=reduced?0:m.elapsed;
    const talk=speaker==='mochi',joy=mood==='bright',shy=mood==='shy',wonder=mood==='curious',wow=mood==='startled';
    const pulse=reduced?0:Math.sin(Math.min(1,t/.55)*Math.PI);
    const bob=reduced?0:Math.sin(t*5)*Math.exp(-t*1.3);
    const blend=reduced?1:1-Math.exp(-6*dt);
    const answering=/[ก-๙]/.test(shot.beat);
    m.x+=((answering?-.34:talk?-.12:.38)-m.x)*blend;
    m.zoom+=((reduced?1:1.13)-m.zoom)*blend;
    camera.layers.enable(1);
    camera.position.set(m.x*2.2,3.36,7.5);
    camera.lookAt(m.x,1.15,0);
    camera.zoom=Math.min(size.height/3.14,size.width/5.86)*m.zoom;
    camera.updateProjectionMatrix();
    player.update(t+1.1);
    player.base.rotation.y=.48;
    player.neck.rotation.x+=.39+(answering?.22*bob:.06*bob);
    player.neck.rotation.y+=answering?.17*Math.sin(6*t)*pulse:0;
    player.emote(0,answering?.89:.34,.41);
    player.followHands(answering?1.13*pulse:0);
    pet.update(t);
    pet.cloth.visible=!shot.beat.startsWith('doorstep');
    pet.envelope.visible=/^(letter|doorstep|homecoming|moon)/.test(shot.beat);
    const speech=reduced?0:Math.sin(17*t)*Math.exp(-1.2*t);
    pet.lips!.scale.set(talk?(joy?1.36:wow?.69:1):.86,talk?((shy?.44:wow?1.48:1)+speech*.33):.69,1);
    pet.base.rotation.y=answering?-.61:talk?-.19:.78;
    pet.neck.rotation.z+=talk?(wonder?-.24:shy?.18:.09*bob):-.08;
    pet.neck.rotation.x+=talk?(shy?.28:wow?-.16:.1*bob):-.17;
    pet.hop.position.y=talk&&(joy||wow)?.24*pulse:0;
    pet.lids.scale.y*=talk?(joy?.14:shy?.56:wow?1.21:1):1;
    pet.ears.forEach((ear,i)=>{
      const tilt=!talk?.41:wow?.09:shy?.19:wonder&&i?.04:joy?.82:.52;
      ear.rotation.z=(i?1:-1)*(tilt+.11*bob);
      ear.rotation.x=shy&&talk?.33:.05*bob;
    });
    friend.update(t+.85);
    friend.base.rotation.y=talk?-.6:-.14;
    friend.neck.rotation.x+=talk?.52:.34+(shy?.21:wow?-.13:.11*bob);
    friend.neck.rotation.z+=talk?.08:wonder?.18:shy?-.13:.05*bob;
    friend.torso.rotation.x+=!talk&&shy?.08:0;
    friend.emote(!talk&&shy?.8:0,talk?.33:joy?1:wow?.07:.51,talk?.7:0);
    if(!talk){
      friend.grip.position.set(.04,joy?1.16+.21*pulse:shy?1.09:.93+.13*bob,.56+.1*pulse);
      friend.followHands(joy?.91+.35*bob:0);
      if(wow)friend.expression.lips.scale.set(.66,1.52,1);
      else if(!reduced)friend.expression.lips.scale.y*=1+.19*Math.sin(20*t)*Math.exp(-t*.75);
    }else{
      friend.grip.position.set(.08,.95,.54);
      friend.followHands();
    }
  });
  return <>
    <hemisphereLight intensity={night?1.55:2.05} color={night?'#c7cbff':'#fff9ef'} groundColor="#ffdbb5"/>
    <directionalLight position={[-3,6,4]} intensity={night?1.34:1.94} color="#ffead4"/>
    <directionalLight position={[2,2,-4]} intensity={1.47} color={night?'#b8bbff':'#fff4a8'}/>
    <primitive object={scenery}/>
    <primitive object={player.base} position={[-1.54,0,-.06]} scale={.76}/>
    <primitive object={pet.base} position={[0,0,.49]} scale={1.36}/>
    <primitive object={friend.base} position={[1.54,0,0]} scale={.78}/>
  </>;
}
export default function StoryStage({shot}:{shot:Shot}){
  const reduced=useReducedMotion();
  return <Canvas orthographic dpr={[1,1.25]} gl={{alpha:true,antialias:true}} frameloop={reduced?'demand':'always'}>
    <Actors shot={shot} reduced={reduced}/>
  </Canvas>;
}
