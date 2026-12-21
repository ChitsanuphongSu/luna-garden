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
import { CROP_MAP } from '../game/data';
import { beds, building, bunny, center, farmer, landscape, release } from './models';

interface Props {
  state:GameState;
  actionEffects:PlotActionEffect[];
  feedbacks:FloatingFeedback[];
  onClickPlot:(index:number)=>void;
  onHoverPlot:(index:number|null)=>void;
  exit:()=>void;
  paused:boolean;
}
// Both the orthographic camera and accessible DOM hit targets share this framing.
function framing(w:number,h:number){
  const mobile=w/h<.95;
  return {mobile,angle:mobile?.68:.52,zoom:Math.min(w/(mobile?7.65:14.8),h/(mobile?12:11.18))};
}

type Destination={index:number;tool:GameState['activeTool'];seed:string};
function World({state,actionEffects,night,rain,exit,measure,request,input,onClickPlot,paused}:Pick<Props,'state'|'exit'|'actionEffects'|'onClickPlot'|'paused'> & {
  input:Direction;
  request:React.MutableRefObject<Destination|null>;
  night:boolean; rain:boolean; measure:(s:string)=>void;
}){
  const {camera,size,gl}=useThree();
  const {mobile, angle, zoom}=framing(size.width,size.height);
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
  const ground=useMemo(()=>landscape(mobile,night,wind),[mobile,night,wind]);
  const house=useMemo(()=>building(true,night,wind),[night,wind]);
  const greenhouse=useMemo(()=>building(false,night,wind),[night,wind]);
  const crops=useMemo(()=>beds(state.plots.filter(p=>p.zone===1),mobile,wind),[state.plots,mobile,wind]);
  const player=useMemo(farmer,[]);
  const mochi=useMemo(bunny,[]);
  const chores=useMemo(()=>gardenActions(player,mochi),[player,mochi]);
  const walk=useMemo(()=>gardenWalk(player,mochi),[player,mochi]);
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
  },[gl,ground,house,greenhouse,rain,mobile]);
  const drifting=useRef<InstancedMesh>(null);
  const petal=useMemo(()=>new Object3D(),[]);
  const ears=useRef<(Mesh|null)[]>([]);
  const stats=useRef({frames:0,start:0});
  useFrame(({clock},delta)=>{
    const t=clock.elapsedTime;
    const steering=!paused && !!(input.x || input.z);
    if(steering){
      request.current=null;
      activeTrip.current=null;
      chores.reset();
    }
    const trip=request.current;
    if(trip && (paused || trip.tool!==state.activeTool || (trip.tool==='SEED' && trip.seed!==state.selectedSeedId))){
      request.current=null;
      activeTrip.current=null;
      walk.cancel();
    }else if(trip && trip!==activeTrip.current){
      activeTrip.current=trip;
      if(reduced){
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
      ears.current.forEach((ear,i)=>{
        if(!ear)return;
        const flick=Math.pow(Math.max(0,Math.sin(t*1.68+i*.52)),8);
        ear.rotation.z=(i?1:-1)*(.43+.22*Math.sin(10*t+i)*flick+.035*Math.sin(t*3.42));
      });
    }
    if(!paused){
      const arrived=walk.frame(delta,mobile,input,state.plots,reduced);
      if(arrived!==null && request.current?.index===arrived){
        request.current=null;
        activeTrip.current=null;
        onClickPlot(arrived);
      }
      if(wind && !steering)chores.frame(delta,mobile,ears.current);
    }
    if(drifting.current && !reduced){
      for(let i=0;i<24;i++){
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
    <RunningWater night={night} rain={rain} reduced={reduced}/>
    <GardenLight night={night} geometry={ground}/>
    {!reduced && !rain && <instancedMesh ref={drifting} args={[undefined,undefined,24]} frustumCulled={false} layers-mask={2}>
      <sphereGeometry args={[1,7,5]}/><meshStandardMaterial color="#ffafba"/>
    </instancedMesh>}
    <hemisphereLight args={[night?'#a49aff':'#fff7ed',night?'#ac85d2':'#ffd7bc',night?1.34:rain?1.62:1.68]}/>
    <directionalLight position={[-5,8,5]} intensity={night?1.14:rain?.9:1.86}
      color={night?'#b2a1ff':rain?'#c4deff':'#ffefd7'} castShadow
      shadow-camera-layers-mask={3} shadow-radius={mobile?3.7:6.4} shadow-mapSize={mobile?[1024,1024]:[2048,2048]} shadow-camera-left={-10} shadow-camera-right={10}
      shadow-camera-top={10} shadow-camera-bottom={-10} shadow-intensity={.8} shadow-normalBias={.022} shadow-bias={-.00012}/>
    <directionalLight position={[4,4,-6]} intensity={night?1.31:1.04} color={night?'#aaa3ff':'#ffdc9e'}/>
    {night && <>
      <pointLight position={[-x+.88,1.59,z+2.83]} args={['#ffad44',6.6,5]}/>
      <pointLight position={[x,1.4,z+.5]} args={['#ffc15e',12,5]}/>
      <pointLight position={[mobile?-1.5:-3.5,3.85,6.58]} args={['#ffd3a1',12,6]}/>
      <pointLight position={[x,1.46,z+2.92]} args={['#ffae4e',7,5]}/>
      <pointLight position={[.55,3.6,2.8]} args={['#c5caff',17,7]}/>
    </>}
    <primitive object={chores.group}/>
    <primitive object={ground}/>
    <primitive object={house} position={[-x,0,z]} rotation-y={.27} scale={scale}/>
    <primitive object={greenhouse} position={[x,0,z]} rotation-y={-.36} scale={scale}/>
    <primitive object={crops}/>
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

export default function Garden3D({state,actionEffects,feedbacks,onClickPlot,onHoverPlot,exit,paused}:Props){
  const [preview,setPreview]=useState<'day'|'night'|'rain'|null>(null);
  const [stats,setStats]=useState('');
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
  const {mobile,angle,zoom}=framing(w,h);
  const night=preview?preview==='night':state.timePhase==='NIGHT';
  const rain=preview?preview==='rain':state.weather==='RAINY';
  const last=feedbacks.at(-1);
  return <div className="absolute inset-0 bg-[#91b26a]" ref={container}>
    <Canvas orthographic dpr={[1,1.25]} shadows={{type:PCFShadowMap}}
      gl={{antialias:true}} fallback={<button onClick={exit}>กลับสวน 2D</button>}>
      <World input={input} request={request} onClickPlot={onClickPlot} paused={paused} actionEffects={actionEffects} state={state} night={night} rain={rain} exit={exit} measure={setStats}/>
    </Canvas>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{
      background:night
        ?'radial-gradient(ellipse at center, transparent 53%, #221b5944 95%),linear-gradient(#4146a11a,transparent 50%)'
        :rain?'linear-gradient(#48658030,#5588ac20)'
        :'radial-gradient(ellipse at 19% 5%, #ffdf8d36, transparent 52%), radial-gradient(ellipse, transparent 57%, #99642323)'
    }}/>
    {night && !rain && <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
      {Array.from({length:28},(_,i)=><i key={i} className="absolute rounded-full motion-safe:animate-pulse" style={{
        width:4,height:4,background:'#fff49e',boxShadow:'0 0 7px 2px #ffc342bb',
        animationDelay:(i*.41)+'s',left:(i%2?84+i*11%16:i*7%11)+'%',top:(28+i*23%49)+'%'
      }}/>)}
    </div>}
    {rain && <WeatherParticles season={state.season} weather="RAINY"/>}
    {state.plots.filter(p=>p.zone===1).map(p=>{
      const [x,z]=center(p,mobile);
      const y=(z-.75)*Math.sin(angle)+.6*Math.cos(angle);
      const d=(mobile?1.26:1.81)*zoom;
      return <button key={p.index} data-plot={p.index} disabled={paused}
        aria-label={`แปลง ${p.index+1} ${p.cropId?CROP_MAP[p.cropId].nameTh:'ว่าง'}`}
        onClick={()=>{
          input.stop();
          request.current={index:p.index,tool:state.activeTool,seed:state.selectedSeedId};
        }}
        onPointerEnter={()=>onHoverPlot(p.index)} onPointerLeave={()=>onHoverPlot(null)}
        className="absolute cursor-pointer rounded-xl hover:bg-white/10 hover:ring-2 hover:ring-amber-100 focus-visible:ring-4 focus-visible:ring-yellow-300"
        style={{left:w/2+x*zoom,top:h/2+y*zoom,width:d*.96,height:d*Math.sin(angle)*.99,transform:'translate(-50%,-50%)'}}>
        {p.cropId && <span className="absolute left-1/4 bottom-full w-1/2 h-[40%] rounded-t-full" />}
      </button>;
    })}
    <div className="absolute top-[128px] right-2 md:top-[78px] z-[29] flex items-center gap-1 text-sm text-[#523925]">
      <div className="storybook-panel rounded-2xl flex md:flex-col p-1 shadow-md">
        {([['day','เช้า',Sun],['night','ค่ำ',Moon],['rain','ฝน',CloudRain]] as const).map(([key,label,Icon])=>
          <button key={key} title={'จำลอง'+label} aria-label={'จำลอง'+label} aria-pressed={preview===key}
            className="p-2.5 rounded-xl aria-pressed:bg-[#f4c778] cursor-pointer" onClick={()=>setPreview(preview===key?null:key)}><Icon size={20}/></button>)}
        <button onClick={exit} className="font-bold p-2 cursor-pointer" title="กลับสวน 2D">2D</button>
      </div>
    </div>
    {!paused && <GardenStick input={input}/>}
    <output data-stats={stats} className="pointer-events-none absolute left-2 top-[136px] md:top-[78px] rounded-full bg-[#342717c9] px-3 py-1 text-xs text-white">
      {preview?'จำลอง · '+({day:'เช้า',night:'ค่ำ',rain:'ฝน'})[preview]:'สวน 3D'} · เก็บแล้ว {state.todayStats.harvestedCount}<span className="hidden lg:inline [@media(any-pointer:coarse)]:hidden"> · WASD เดิน</span>
    </output>
    {state.tutorialStep !== null && !paused && !last && state.activeTool !== 'SEED' && (
      <div className="absolute bottom-[99px] md:bottom-[110px] pointer-events-none inset-x-0 text-center">
        <span className="rounded-full bg-[#fff7e4ed] px-4 py-2 text-sm text-[#463624] shadow">
          {['แตะหัวไชเท้าสีขาวเพื่อเก็บเกี่ยว','เลือกจอบแล้วแตะแปลงหญ้า','เลือกเมล็ดแล้วแตะดินที่พรวนไว้','เลือกบัวรดน้ำแล้วแตะต้นกล้า','กดเข้านอนเพื่อจบวัน'][state.tutorialStep]}
        </span>
      </div>
    )}
    {last && <div role="status" className="absolute top-[38%] left-1/2 -translate-x-1/2 rounded-xl px-4 py-2 bg-[#fff6e4] text-[#503620] shadow pointer-events-none text-sm">{last.text}</div>}
  </div>
}
