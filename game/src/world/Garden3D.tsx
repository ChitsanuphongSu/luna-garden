import {ModalShell} from '../components/ModalShell';
import {Vector3} from 'three';
import {follow,softenCover} from './gardenView';
import {choose,reachable,bedsInReach,type Target,type Pet} from './gardenInteraction';
import {GardenLife} from './GardenLife';
import {usePreferences} from '../game/preferences';
import {soundFX} from '../game/sound';
import {getAffectedIndices,getEffectiveGrowDays} from '../game/engine';
import {Droplet,Star,Store} from 'lucide-react';
import { Direction, GardenStick } from './GardenStick';
import { gardenWalk } from './gardenWalk';
import { gardenActions } from './gardenActions';
import { RunningWater } from './RunningWater';
import { GardenLight } from './GardenLight';
import { Canvas, createPortal, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CloudRain, Moon, Sun } from 'lucide-react';
import { InstancedMesh, Object3D, type Mesh } from 'three';
import { PCFShadowMap } from 'three';
import { WeatherParticles } from '../components/scene/WeatherParticles';
import type { GameState, PlotActionEffect, FloatingFeedback } from '../game/types';
import { CROP_MAP,DECORATIONS } from '../game/data';
import { gardenDecor,beds, building, bunny, center, companion, dressedFarmer, landscape, release } from './models';

interface Props {
  state:GameState;
  actionEffects:PlotActionEffect[];
  feedbacks:FloatingFeedback[];
  onClickPlot:(index:number)=>void;
  onHoverPlot:(index:number|null)=>void;
  exit:()=>void;
  paused:boolean;
  onVillage:()=>void;
  expand:()=>void;
  assign:(slot:string,id:string|null)=>void;
  onPet:(id:Pet)=>void;
}
// Both the orthographic camera and accessible DOM hit targets share this framing.
function framing(w:number,h:number,zone:number){
  const mobile=w/h<.95;
  if(zone>1)return {mobile,angle:mobile?.76:.61,zoom:Math.min(w/(mobile?11.8:18.2),h/13)};
  return {mobile,angle:mobile?.68:.52,zoom:Math.min(w/(mobile?7.65:14.8),h/(mobile?12:11.18))};
}

type Destination={index:number;tool:GameState['activeTool'];seed:string};
type Board={
  position:React.MutableRefObject<{x:number;z:number}>;
  layer:React.RefObject<HTMLDivElement|null>;
  actors:Target[];
  update:(item?:Target)=>void;
  interact:(item:Target)=>void;
};
function World({board,quality,target,state,actionEffects,night,rain,exit,measure,request,input,onClickPlot,paused}:Pick<Props,'state'|'exit'|'actionEffects'|'onClickPlot'|'paused'> & {
  board:Board;
  quality:number;
  target:(index:number|null)=>void;
  input:Direction;
  request:React.MutableRefObject<Destination|null>;
  night:boolean; rain:boolean; measure:(s:string)=>void;
}){
  const {camera,size,gl}=useThree();
  const {mobile, angle, zoom}=framing(size.width,size.height,state.unlockedZones);
  useLayoutEffect(()=>{
    camera.position.set(0,.94+24*Math.sin(angle),.75+24*Math.cos(angle));
    camera.lookAt(0,.94,.75);
    camera.near=.1;
    camera.far=65;
    camera.zoom=zoom;
    camera.updateProjectionMatrix();
  },[camera,angle,zoom]);
  useEffect(()=>{
    gl.domElement.addEventListener('webglcontextlost',exit);
    return ()=>gl.domElement.removeEventListener('webglcontextlost',exit);
  },[gl,exit]);
  const reduced=useMemo(()=>matchMedia('(prefers-reduced-motion: reduce)').matches,[]);
  const wind=useMemo(()=>reduced?undefined:{value:0},[reduced]);
  const focusPoint=useMemo(()=>new Vector3(),[]);
  const pan=useMemo(follow,[]);
  const ground=useMemo(()=>softenCover(landscape(mobile,night,wind,state.unlockedZones,state.season),focusPoint),[mobile,night,wind,focusPoint,state.unlockedZones,state.season]);
  const decorations=useMemo(()=>gardenDecor(state.decorSlots,mobile,state.unlockedZones,night),[state.decorSlots,mobile,state.unlockedZones,night]);
  useEffect(()=>()=>release(decorations),[decorations]);
  const house=useMemo(()=>building(true,night,wind),[night,wind]);
  const greenhouse=useMemo(()=>building(false,night,wind),[night,wind]);
  const crops=useMemo(()=>softenCover(beds(state.plots.filter(p=>p.zone<=state.unlockedZones),mobile,wind),focusPoint),[state.plots,mobile,wind,focusPoint,state.unlockedZones]);
  const player=useMemo(()=>dressedFarmer(state.avatar??undefined),[state.avatar]);
  const mochi=useMemo(bunny,[]);
  const dog=useMemo(()=>state.pets.pangpond.owned?companion('pangpond'):null,[state.pets.pangpond.owned]);
  const cat=useMemo(()=>state.pets.marmalade.owned?companion('marmalade'):null,[state.pets.marmalade.owned]);
  useEffect(()=>()=>{if(dog)release(dog.base)},[dog]);
  useEffect(()=>()=>{if(cat)release(cat.base)},[cat]);
  const chores=useMemo(()=>gardenActions(player,mochi),[player,mochi]);
  const walk=useMemo(()=>gardenWalk(player,mochi),[player,mochi]);
  const plots=useMemo(()=>bedsInReach(state),[state.plots,state.activeTool,state.unlockedZones]);
  const previous=useRef<Target|undefined>(undefined);
  const activeTrip=useRef<Destination|null>(null);
  const warmed=useRef(false);
  useLayoutEffect(()=>{
    if(!reduced)chores.prepare(state.plots);
    warmed.current=false;
  },[chores,reduced]);
  const lastEffect=useRef(-1);
  useLayoutEffect(()=>{
    const fresh=actionEffects.filter(e=>e.id>lastEffect.current);
    if(!fresh.length)return;
    lastEffect.current=fresh[fresh.length-1].id;
    if(!reduced)chores.begin(fresh,state.plots);
  },[actionEffects,state.plots,reduced,chores]);
  useEffect(()=>()=>chores.dispose(),[chores]);
  useEffect(()=>()=>release(ground),[ground]);
  useEffect(()=>()=>{release(house);release(greenhouse)},[house,greenhouse]);
  useEffect(()=>()=>release(crops),[crops]);
  useEffect(()=>()=>{release(player.base);release(mochi.base)},[player,mochi]);
  // Both layers cast into the cached shadow map. Only layer 1 redraws each frame.
  useLayoutEffect(()=>{
    gl.shadowMap.autoUpdate=false;
    gl.shadowMap.needsUpdate=true;
    return ()=>{gl.shadowMap.autoUpdate=true};
  },[gl,ground,house,greenhouse,rain,mobile,quality,decorations]);
  const drifting=useRef<InstancedMesh>(null);
  const petal=useMemo(()=>new Object3D(),[]);
  const ears=useRef<(Mesh|null)[]>([]);
  const gesture=useRef(0);
  const stats=useRef({frames:0,start:0});
  useFrame(({clock},delta)=>{
    const t=clock.elapsedTime;
    if(paused || input.interrupt){
      input.interrupt=false;
      input.stop();
      walk.halt();
      if(request.current)target(null);
      request.current=activeTrip.current=null;
    }
    gesture.current=Math.max(0,gesture.current-Math.min(delta,.06));
    const steering=!paused && !gesture.current && !!(input.x || input.z);
    if(input.pin!==undefined && request.current){
      request.current=activeTrip.current=null;
      target(null);
      walk.halt();
    }
    if(steering){
      input.pin=undefined;
      if(request.current)target(null);
      request.current=null;
      activeTrip.current=null;
      chores.reset();
    }
    const trip=request.current;
    if(trip && (paused || trip.tool!==state.activeTool || (trip.tool==='SEED' && trip.seed!==state.selectedSeedId))){
      target(null);
      request.current=null;
      activeTrip.current=null;
      walk.cancel();
    }else if(trip && trip!==activeTrip.current){
      activeTrip.current=trip;
      if(reduced){
        target(null);
        request.current=null;
        onClickPlot(trip.index);
      }else{
        chores.reset();
        walk.go(state.plots[trip.index]);
      }
    }
    if(wind){

      if(warmed.current)chores.finishWarmup();
      warmed.current=true;
      wind.value=t;
      player.update(t);
      mochi.update(t);
      cat?.update(t);
      if(dog){
        dog.update(t);
        dog.base.position.x=(mobile?1.46:2.5)+Math.sin(t*.87)*(mobile?.81:1.46);
        dog.base.rotation.y=1.25*Math.tanh(Math.cos(t*.87)*4);
      }
      ears.current.forEach((ear,i)=>{
        if(!ear)return;
        const flick=Math.pow(Math.max(0,Math.sin(t*1.68+i*.52)),8);
        ear.rotation.z=(i?1:-1)*(.43+.22*Math.sin(10*t+i)*flick+.035*Math.sin(t*3.42));
      });
    }
    if(!paused){
      const arrived=walk.frame(delta,mobile,steering?input:undefined,state.plots,reduced,state.unlockedZones);
      if(arrived!==null && request.current?.index===arrived){
        target(null);
        request.current=null;
        activeTrip.current=null;
        onClickPlot(arrived);
      }
      if(wind && !steering)chores.frame(delta,mobile,ears.current);
    }
    const cameraOffset=pan(walk.pos,Math.min(.06,delta),mobile,reduced);
    // Reserve space for the tool dock on short landscape screens.
    if(size.height<=520 && !mobile)cameraOffset.z+=2.1;
    if(state.unlockedZones>1){
      cameraOffset.x+=mobile?2.05:2.9;
      cameraOffset.z+=1.1;
    }
    camera.position.x=cameraOffset.x;
    camera.position.z=.75+24*Math.cos(angle)+cameraOffset.z;
    camera.updateMatrixWorld();
    focusPoint.copy(player.base.position);
    focusPoint.y+=mobile?.68:.92;
    focusPoint.applyMatrix4(camera.matrixWorldInverse);
    const layer=board.layer.current;
    const d=mobile?1.26:1.81, ox=(mobile?.6:.643)-d, oz=2.73-d;
    if(layer){
      layer.style.transform='translate('+(-cameraOffset.x*zoom)+'px,'+(-cameraOffset.z*Math.sin(angle)*zoom)+'px)';
      for(const actor of board.actors){
        const animal=actor.id==='mochi'?mochi:actor.id==='pangpond'?dog:actor.id==='marmalade'?cat:null;
        if(animal){
          const p=animal.base.position;
          if(animal!==mochi){
            // Companions step out of the walking lane, never block the player.
            const home=animal===cat?(mobile?-2:-3.47):(mobile?1.46:2.5);
            if(reduced || animal===cat)p.x=home;
            p.z=.15;
            const dx=p.x-player.base.position.x,dz=p.z-player.base.position.z;
            const gap=Math.hypot(dx,dz);
            if(gap<d*.7)p.z-=Math.sqrt((d*.7)**2-dx*dx)+dz;
          }
          actor.x=(p.x-ox)/d;actor.z=(p.z-oz)/d;
        }
        const el=layer.querySelector<HTMLElement>('[data-actor="'+actor.id+'"]');
        if(!el)continue;
        const height=(animal?.48:actor.id==='gate'?1:.94)*(mobile?.72:1);
        el.style.left=size.width/2+(ox+actor.x*d)*zoom+'px';
        el.style.top=size.height/2+((oz+actor.z*d-.75)*Math.sin(angle)+(.94-height)*Math.cos(angle))*zoom+'px';
      }
    }
    board.position.current=walk.pos;
    const items=plots.concat(board.actors);
    const pinned=items.find(a=>a.id===input.pin);
    if(!pinned || !reachable(walk.pos,pinned))input.pin=undefined;
    const next=paused || request.current?undefined:choose(walk.pos,walk.yaw,items,input.pin);
    if(previous.current?.id!==next?.id || previous.current?.verb!==next?.verb || previous.current?.name!==next?.name){
      previous.current=next;
      board.update(next);
    }
    if(input.use!==undefined){
      const item=items.find(a=>a.id===input.use);
      input.use=undefined;
      if(item && !paused && !request.current && reachable(walk.pos,item)){
        walk.halt();
        if(typeof item.id==='number' && !reduced)gesture.current=.52;
        board.interact(item);
      }
    }
    if(drifting.current && !reduced){
      for(let i=0;i<(quality+1)*8;i++){
        const phase=t*(.09+.015*(i%5))+i*1.618;
        const y=4.5*(1-phase%1);
        const x=(i%2?-1:1)*((mobile?3:5.7)+1.14*Math.sin(phase*5+i));
        petal.position.set(x,y,(i*13%11)-2.7);
        petal.rotation.set(phase*4,i+phase*6,phase*8);
        petal.scale.set(.051,.014,.087);
        petal.updateMatrix();
        drifting.current.setMatrixAt(i,petal.matrix);
      }
      drifting.current.instanceMatrix.needsUpdate=true;
    }
    const s=stats.current;
    if(!s.start)s.start=t;
    if(t-s.start>=2){
      measure(`${(s.frames/(t-s.start)).toFixed(1)} FPS · ${gl.info.render.calls} calls`);
      s.frames=0;
      s.start=t;
    }
    s.frames++;
  });
  const scale=mobile?.704:.963;
  const x=mobile?1.98:3.88;
  const z=mobile?-2.34:-2.16;
  return <>
    {!reduced && <GardenLife night={night} rain={rain} mobile={mobile} density={quality+1}/>}
    <RunningWater night={night} rain={rain} reduced={reduced}/>
    <GardenLight night={night} geometry={ground}/>
    {!reduced && !rain && <instancedMesh ref={drifting} args={[undefined,undefined,(quality+1)*8]} frustumCulled={false} layers-mask={2}>
      <sphereGeometry args={[1,7,5]}/><meshStandardMaterial color="#ffafba"/>
    </instancedMesh>}
    <hemisphereLight args={[night?'#a49aff':'#fff7ed',night?'#ac85d2':'#ffd7bc',night?1.34:rain?1.62:1.68]}/>
    <directionalLight position={[-5,8,5]} intensity={night?1.14:rain?.9:1.86}
      color={night?'#b2a1ff':rain?'#c4deff':'#ffefd7'} castShadow
      shadow-camera-layers-mask={3} shadow-radius={mobile?3.7:6.4} key={quality} shadow-mapSize={quality===0?[512,512]:quality===1?[1024,1024]:[2048,2048]} shadow-camera-left={-10} shadow-camera-right={10}
      shadow-camera-top={10} shadow-camera-bottom={-10} shadow-intensity={.8} shadow-normalBias={.022} shadow-bias={-.00012}/>
    <directionalLight position={[4,4,-6]} intensity={night?1.31:1.04} color={night?'#aaa3ff':'#ffdc9e'}/>
    {night && <>
      <pointLight position={[-x+.88,1.59,z+2.83]} args={['#ffad44',6.6,5]}/>
      <pointLight position={[x,1.4,z+.5-(mobile?1.05:1.33)]} args={['#ffc15e',12,5]}/>
      <pointLight position={[mobile?-1.5:-3.5,3.85,6.58]} args={['#ffd3a1',12,6]}/>
      <pointLight position={[x,1.46,z+2.92-(mobile?1.05:1.33)]} args={['#ffae4e',7,5]}/>
      <pointLight position={[.55,3.6,2.8]} args={['#c5caff',17,7]}/>
    </>}
    <primitive object={chores.group}/>
    <primitive object={ground}/>
    <primitive object={decorations}/>
    <primitive object={house} position={[-x,0,z]} rotation-y={.27} scale={scale}/>
    <primitive object={greenhouse} position={[x,0,z-(mobile?1.05:1.33)]} rotation-y={-.36} scale={scale}/>
    <primitive object={crops}/>
    {dog&&<primitive object={dog.base} position={[mobile?1.46:2.5,0,.15]} scale={mobile?.76:1}/>}
    {cat&&<primitive object={cat.base} position={[mobile?-2.0:-3.47,0,.14]} rotation-y={.63} scale={mobile?.82:1.1}/>}
    <primitive object={player.base} position={[mobile?-2.26:-3.858,0,4.375]} scale={mobile?.855:1.216} rotation-y={.38}/>
    <group>
      <primitive object={mochi.base} position={[mobile?-2.92:-5.13,0,5.49]} rotation-y={.35} scale={mobile?1.05:1.246}/>
      {createPortal([-1,1].map((v,i)=><mesh layers-mask={2} key={v} ref={el=>{ears.current[i]=el}} position={[.425*v,.694,.105]} scale={[.257,.686,.28]} rotation-z={v*.43}>
        <sphereGeometry args={[.5,18,14]}/><meshStandardMaterial color="#ffe2bc"/>
        <mesh layers-mask={2} position={[0,-.045,.275]} scale={[.63,.76,.52]}>
          <sphereGeometry args={[.5,16,12]}/><meshStandardMaterial color="#ffb6a2"/>
        </mesh>
      </mesh>),mochi.head)}
    </group>
  </>;
}

export default function Garden3D({state,actionEffects,feedbacks,onClickPlot,onHoverPlot,exit,paused:blocked,onVillage,onPet,expand,assign}:Props){
  const [slot,pickSlot]=useState<string>();
  const paused=blocked||!!slot;
  const layer=useRef<HTMLDivElement>(null);
  const position=useRef({x:-1.48,z:1.91});
  const reachableFromView=(item:Target)=>reachable(position.current,item);
  const [focus,update]=useState<Target>();
  const [hint,notify]=useState('');
  useEffect(()=>{
    if(!hint)return;
    const id=setTimeout(()=>notify(''),1800);
    return ()=>clearTimeout(id);
  },[hint]);
  const [preview,setPreview]=useState<'day'|'night'|'rain'|null>(null);
  const [destination,target]=useState<number|null>(null);
  const {quality:setting}=usePreferences();
  const [adaptive,setAdaptive]=useState(()=>innerWidth<800?1:2);
  const quality=setting==='auto'?adaptive:setting==='low'?0:setting==='medium'?1:2;
  const [stats,setStats]=useState('');
  const slow=useRef(0);
  function measure(value:string){
    setStats(value);
    slow.current=setting==='auto' && !document.hidden && parseFloat(value)<42?slow.current+1:0;
    if(slow.current>=2){
      setAdaptive(q=>Math.max(0,q-1));
      slow.current=0;
    }
  }
  const [size,setSize]=useState([innerWidth,innerHeight]);
  const input=useMemo(()=>new Direction(),[]);
  const request=useRef<Destination|null>(null);
  const container=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const observer=new ResizeObserver(([entry])=>setSize([entry.contentRect.width,entry.contentRect.height]));
    observer.observe(container.current!);
    return ()=>observer.disconnect();
  },[]);
  const [w,h]=size;
  const {mobile,angle,zoom}=framing(w,h,state.unlockedZones);
  const actors=useMemo(()=>{
    const result:Target[]=[{id:'gate',x:.56,z:-.75,name:'หมู่บ้าน',verb:'ไป'}];
    for(const id of ['mochi','pangpond','marmalade'] as const){
      if(state.pets[id].owned)result.push({id,x:0,z:0,verb:'ลูบ',name:{mochi:'โมจิ',pangpond:'ปังปอนด์',marmalade:'มาร์มาเลด'}[id]});
    }
    return result;
  },[mobile,state.pets]);
  function interact(item:Target){
    const id=item.id;
    if(typeof id==='number')onClickPlot(id);
    else if(id==='gate'){input.stop();onVillage()}
    else onPet(id);
  }
  const night=preview?preview==='night':state.timePhase==='NIGHT';
  const rain=preview?preview==='rain':state.weather==='RAINY';
  useEffect(()=>{
    let stop:(()=>void)|undefined;
    function sync(){
      stop?.();
      stop=state.soundEnabled && !document.hidden?soundFX.garden(night,rain):undefined;
    }
    sync();
    document.addEventListener('visibilitychange',sync);
    return ()=>{stop?.();document.removeEventListener('visibilitychange',sync)};
  },[night,rain,state.soundEnabled]);
  const [hover,pointAt]=useState<number>();

  const centerId=destination??hover??focus?.id;
  const tile=typeof centerId==='number'?state.plots[centerId]:null;
  const tool=tile?.cropId && tile.growthDays>=getEffectiveGrowDays(tile,CROP_MAP[tile.cropId])?'HARVEST':state.activeTool;
  const level=tool==='HOE'?state.tools.hoe:tool==='WATER'?state.tools.water:tool==='HARVEST'?state.tools.basket:1;
  const affected=tile && state.activeTool!=='DECOR'?getAffectedIndices(tile.index,level,state.plots,state.unlockedZones):[];
  const last=feedbacks.at(-1);
  return <div className="absolute inset-0 bg-[#91b26a]" ref={container}>
    <Canvas orthographic dpr={quality===0?.8:quality===1?1:Math.min(devicePixelRatio,1.25)} shadows={{type:PCFShadowMap}}
      gl={{antialias:true}} fallback={<button onClick={exit}>กลับสวน 2D</button>}>
      <World board={{position,actors,layer,update,interact}} input={input} request={request} onClickPlot={onClickPlot} paused={paused} actionEffects={actionEffects} state={state} night={night} rain={rain} exit={exit} measure={measure} quality={quality} target={target}/>
    </Canvas>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{
      background:night
        ?'radial-gradient(ellipse at center, transparent 53%, #221b5944 95%),linear-gradient(#4146a11a,transparent 50%)'
        :rain?'linear-gradient(#48658030,#5588ac20)'
        :'radial-gradient(ellipse at 19% 5%, #ffdf8d36, transparent 52%), radial-gradient(ellipse, transparent 57%, #99642323)'
    }}/>
    {rain && <WeatherParticles season={state.season} weather="RAINY"/>}
    <div ref={layer} className="absolute inset-0 pointer-events-none">
    {actors.slice().reverse().map(actor=><button key={actor.id} disabled={paused} data-actor={actor.id}
      className="garden-actor pointer-events-auto" data-focused={actor.id===focus?.id}
      aria-label={actor.verb+actor.name} style={{width:zoom*(mobile?.88:1.22),height:zoom*(mobile?1.02:1.46)}}
      onClick={()=>{
        if(actor.id==='gate' && !reachableFromView(actor)){notify('เดินขึ้นมาที่ทางออก แล้วกดไปหมู่บ้าน');return}
        if(!reachableFromView(actor)){notify('เดินเข้าใกล้'+actor.name+'อีกนิด');return}
        input.pin=actor.id;
        notify('');
      }}>
        {actor.id==='gate' && <span aria-hidden className="shop-marker"><Store size={16}/> ไปหมู่บ้าน</span>}
      </button>)}
    {state.plots.filter(p=>p.zone<=state.unlockedZones).map(p=>{
      const [x,z]=center(p,mobile);
      const y=(z-.75)*Math.sin(angle)+.6*Math.cos(angle);
      const d=(mobile?1.26:1.81)*zoom;
      const mature=p.cropId && p.growthDays>=getEffectiveGrowDays(p,CROP_MAP[p.cropId]);
      const thirsty=p.cropId && !mature && !p.watered && state.weather!=='RAINY';
      const selected=destination===p.index || (!paused && destination===null && focus?.id===p.index);
      return <button key={p.index} data-plot={p.index} disabled={paused}
        aria-label={`แปลง ${p.index+1} ${p.cropId?CROP_MAP[p.cropId].nameTh :'ว่าง'}${mature?' พร้อมเก็บ':thirsty?' ต้องรดน้ำ':''}`}
        onClick={()=>{
          input.stop();
          target(p.index);
          request.current={index:p.index,tool:state.activeTool,seed:state.selectedSeedId};
        }}
        onPointerEnter={()=>{pointAt(p.index);onHoverPlot(p.index)}} onPointerLeave={()=>{pointAt(undefined);onHoverPlot(null)}}
        className="absolute pointer-events-auto cursor-pointer rounded-xl transition-shadow hover:bg-white/10 hover:ring-2 hover:ring-amber-100 focus-visible:ring-4 focus-visible:ring-yellow-300"
        style={{boxShadow:selected?'inset 0 0 0 3px #fff6ab,0 0 13px #ffd749':affected.includes(p.index)?'inset 0 0 0 3px #ffe99a':undefined,left:w/2+x*zoom,top:h/2+y*zoom,width:d*.96,height:d*Math.sin(angle)*.99,transform:'translate(-50%,-50%)'}}>
        {(selected || mature || thirsty) && <i aria-hidden className="absolute pointer-events-none right-0 top-0 p-1 rounded-full shadow bg-[#fff9e4]">
          {selected?<b className="text-amber-700">▼</b>:mature?<Star size={14} fill="#ffcb47" color="#c17a2c"/>:<Droplet size={14} color="#377ca5" fill="#81dafa"/>}
        </i>}
        {p.cropId && <span className="absolute left-1/4 bottom-full w-1/2 h-[40%] rounded-t-full" />}
      </button>;
    })}
    </div>
    <div className="field-options">
      {state.unlockedZones<4 && <button onClick={expand}>ขยายสวน · {state.plots.filter(p=>p.zone<=state.unlockedZones).length}/24</button>}
      {state.activeTool==='DECOR' && <button onClick={()=>pickSlot('slot_0')}>จัดวางของ</button>}
    </div>
    {slot && <ModalShell onClose={()=>pickSlot(undefined)} ariaLabel="ตกแต่งสวน">
      <div className="town-panel"><h2>จัดวางของรอบสวน</h2>
        <div className="directions">{DECORATIONS.map((d,i)=><button key={i} onClick={()=>pickSlot('slot_'+i)}>{slot==='slot_'+i?'✓ ':''}จุด {i+1} · {DECORATIONS.find(m=>m.id===state.decorSlots['slot_'+i])?.nameTh??'ว่าง'}</button>)}</div>
        <p>เลือกของที่เป็นเจ้าของ</p>
        {DECORATIONS.filter(d=>state.ownedDecors.includes(d.id)).map(d=><button key={d.id} onClick={()=>assign(slot,d.id)}>{d.nameTh}</button>)}
        <button onClick={()=>assign(slot,null)}>เก็บเข้าคลัง</button>
        <button onClick={()=>pickSlot(undefined)}>เสร็จแล้ว</button>
      </div></ModalShell>}
    {hint && <span role="status" className="absolute top-[29%] left-1/2 -translate-x-1/2 rounded-full px-4 py-2 bg-amber-50 text-amber-950 pointer-events-none whitespace-nowrap">{hint}</span>}
    <div className="garden-weather absolute top-[128px] right-2 md:top-[78px] z-[29] flex items-center gap-1 text-sm text-[#523925]">
      <div className="storybook-panel rounded-2xl flex md:flex-col p-1 shadow-md">
        {([['day','เช้า',Sun],['night','ค่ำ',Moon],['rain','ฝน',CloudRain]] as const).map(([key,label,Icon])=>
          <button key={key} title={'จำลอง'+label} aria-label={'จำลอง'+label} aria-pressed={preview===key}
            className="p-2.5 rounded-xl aria-pressed:bg-[#f4c778] cursor-pointer" onClick={()=>setPreview(preview===key?null:key)}><Icon size={20}/></button>)}
        <button onClick={exit} className="font-bold p-2 cursor-pointer" title="กลับสวน 2D">2D</button>
      </div>
    </div>
    {!paused && <GardenStick input={input} focus={focus} tray={state.activeTool==='SEED'||state.activeTool==='DECOR'}/>}
    <output data-stats={stats} className="pointer-events-none absolute left-2 top-[136px] md:top-[78px] rounded-full bg-[#342717c9] px-3 py-1 text-xs text-white">
      {preview?'จำลอง · '+({day:'เช้า',night:'ค่ำ',rain:'ฝน'})[preview]:'สวน 3D'} · เก็บแล้ว {state.todayStats.harvestedCount}<span className="hidden lg:inline [@media(any-pointer:coarse)]:hidden"> · WASD / ↑↓←→ เดิน · E ทำงาน</span>
    </output>
    {state.tutorialStep !== null && !paused && !last && state.activeTool !== 'SEED' && (
      <div className="garden-tip absolute bottom-[99px] md:bottom-[110px] pointer-events-none inset-x-0 text-center">
        <span className="rounded-full bg-[#fff7e4ed] px-4 py-2 text-sm text-[#463624] shadow">
          {['แตะหัวไชเท้าสีขาวเพื่อเก็บเกี่ยว','เลือกจอบแล้วแตะแปลงหญ้า','เลือกเมล็ดแล้วแตะดินที่พรวนไว้','เลือกบัวรดน้ำแล้วแตะต้นกล้า','กดเข้านอนเพื่อจบวัน'][state.tutorialStep]}
        </span>
      </div>
    )}
    {last && <div role="status" className="absolute top-[38%] left-1/2 -translate-x-1/2 rounded-xl px-4 py-2 bg-[#fff6e4] text-[#503620] shadow pointer-events-none text-sm">{last.text}</div>}
  </div>
}
