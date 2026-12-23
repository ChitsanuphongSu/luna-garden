import {useMemo,useEffect,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {GameState,PlotActionEffect,ToolId} from '../game/types';
import {CROPS} from '../game/data';
import {type Recipe} from '../game/business';
import {beds,release,dressedFarmer,bunny} from './models';
import {gardenActions} from './gardenActions';
import {dishColors,pot} from './creekModels';

type Props={state:GameState;message?:string;tool:(t:ToolId)=>void;seed:(id:string)=>void};
export function CreekBar({state:s,message,tool,seed}:Props){
  const options=[['HOE','พรวน'],['SEED','ปลูก'],['WATER','รดน้ำ'],['HARVEST','เก็บ'],['FERTILIZER','ปุ๋ย '+s.fertilizerCount]] as const;
  const ready=s.business.lots.filter(l=>l.status==='ready').length;
  return <div className="river-tools">
    <output aria-live="polite">{message|| (ready?'โรงครัว · รับได้ '+ready+' ชิ้น':'แตะแปลงให้เดินไปทำงาน · เข้าใกล้โรงครัวเพื่อทำอาหาร')}</output>
    <div>{options.map(([t,label])=><button key={t} aria-pressed={s.activeTool===t} onClick={()=>tool(t)}>{label}</button>)}
    {s.activeTool==='SEED'&&<select aria-label="เมล็ดสวนริมห้วย" value={s.selectedSeedId} onChange={e=>{seed(e.target.value);e.target.blur()}}>
      {CROPS.filter(c=>s.seeds[c.id]||c.id===s.selectedSeedId).map(c=><option key={c.id} value={c.id}>{c.nameTh} × {s.seeds[c.id]??0}</option>)}
    </select>}</div>
  </div>
}

export function CreekLife({state,farmer,mochi,effects,breeze,paused,reduced,cooking}:{
  state:GameState;farmer:ReturnType<typeof dressedFarmer>;mochi:ReturnType<typeof bunny>;
  effects:PlotActionEffect[];breeze:{value:number};paused:boolean;reduced:boolean;
  cooking:{remaining:number;recipe?:Recipe}
}){
  const plots=state.business.plots;
  const soil=useMemo(()=>beds(plots,false,breeze),[plots,breeze]);
  const actions=useMemo(()=>gardenActions(farmer,mochi),[farmer,mochi]);
  const latest=useRef(effects.at(-1)?.id??-1);
  useEffect(()=>{
    const fresh=effects.filter(e=>e.id>latest.current);
    if(!fresh.length)return;
    latest.current=fresh.at(-1)!.id;
    if(!reduced)actions.begin(fresh,plots);
  },[effects,plots,actions,reduced]);
  useEffect(()=>()=>release(soil),[soil]);
  useEffect(()=>()=>{actions.reset();farmer.tools.can.visible=false;actions.dispose()},[actions,farmer]);
  const spoon=useRef<T.Group>(null),steam=useRef<T.Group>(null);
  const dish=state.business.lots.filter(l=>l.status==='cooking').at(-1)?.recipeId;
  const wasCooking=useRef(false);
  const hand=useMemo(()=>new T.Vector3(),[]),up=useMemo(()=>new T.Vector3(0,1,0),[]);
  useFrame(({clock},dt)=>{
    if(!paused)actions.frame(dt,false,mochi.ears);
    const stirring=cooking.remaining>0;
    if(stirring&&!wasCooking.current)actions.reset();
    if(stirring){
      farmer.tools.can.visible=false;
      const a=reduced?0:(3.4-cooking.remaining)*5;
      farmer.neck.rotation.x+=.17;
      farmer.torso.rotation.x=.12;
      farmer.grip.position.set(.19*Math.sin(a),1.64+.11*Math.sin(2*a),1.11+.19*Math.cos(a));
      farmer.followHands();
      farmer.emote(.25,cooking.remaining<.75?1:0,.7);
      // Anchor the spoon bowl in the pot, then aim the handle through the near mitten.
      const ladle=spoon.current!;
      ladle.position.set(.15*Math.cos(a),0,.15*Math.sin(a));
      farmer.grip.localToWorld(hand.set(-.605,.004,.058));
      ladle.parent!.worldToLocal(hand);
      hand.sub(ladle.position);
      ladle.scale.y=hand.length()+.08;
      ladle.quaternion.setFromUnitVectors(up,hand.normalize());
    }else if(wasCooking.current){
      actions.reset();
      spoon.current!.rotation.set(0,0,-.35);
      spoon.current!.scale.y=.82;
    }
    wasCooking.current=stirring;
    if(!farmer.tools.hoe.visible&&!farmer.tools.pouch.visible){
      // Idle hands stay free between actions.
      if(farmer.grip.rotation.z===0&&farmer.grip.position.y===.95)farmer.tools.can.visible=false;
    }
    const t=reduced?0:clock.elapsedTime;
    steam.current!.children.forEach((m,i)=>{
      const u=(t*.55+i*.17)%1;
      m.position.set(.22*Math.sin(i*2+t)+u*.16,1.03+u*1.19,.13*Math.cos(i*4+t));
      m.scale.setScalar(.16*Math.sin(Math.PI*u));
    });
  });
  return <>
    <primitive object={soil}/><primitive object={actions.group}/>
    <group position={[pot.x,0,pot.z]}>
      <mesh position={[0,1,0]}><cylinderGeometry args={[.43,.42,.035,20]}/><meshStandardMaterial color={dish?dishColors[dish]:'#ffc56d'}/></mesh>
      <group position={[0,.98,0]}>
        <group ref={spoon}>
          <mesh position={[0,.48,0]}><cylinderGeometry args={[.055,.045,1.13,9]}/><meshStandardMaterial color="#784424"/></mesh>
          <mesh><sphereGeometry args={[.1,8,6]}/><meshStandardMaterial color="#ba7039"/></mesh>
        </group>
      </group>
      <group ref={steam} visible={!!dish}>{Array.from({length:6},(_,i)=><mesh key={i}>
        <icosahedronGeometry args={[1,1]}/><meshBasicMaterial color="#fff9ef" transparent opacity={.68} depthWrite={false}/>
      </mesh>)}</group>
      {dish&&<pointLight intensity={2.4} distance={2.7} color="#ff9746" position={[0,.54,.38]}/>}
    </group>
  </>
}
