import {usePreferences} from '../game/preferences';
import {current} from '../game/lessons';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {useEffect,useMemo,useRef,useState} from 'react';
import * as T from 'three';
import {Direction,GardenStick} from './GardenStick';
import {occupation} from './residentLife';
import {sightline} from './sightline';
import {village,room} from './townModels';
import {dressedFarmer,release,bunny} from './models';
import {dist,doors,ids,route,schedule,spawn,walkable,type Destination,type Villager,type Door,type Point} from '../game/village';
import type {GameState,ModalTab} from '../game/types';
import {residents} from '../game/residents';
import {WeatherParticles} from '../components/scene/WeatherParticles';
import {soundFX} from '../game/sound';

export type Stop=Point & {name:string;verb:string;door?:Door;npc?:Villager;task?:ModalTab|'sleep'|'closet'|'exit'|'note'|'basket'|'market'};
type Props={fail:()=>void;revision:number;state:GameState;paused:boolean;night:boolean;destination?:Destination;arrive:()=>void;use:(s:Stop)=>void};
export function stations(state:GameState){
  const where=state.locationId;
  const list:Stop[]=[];
  const add=(task:Stop['task'],name:string,x=0,z=-1.66,verb='ใช้')=>list.push({x,z,task,name,verb});
  if(where==='plaza'){
    for(const d of doors)list.push({x:d.x,z:d.z,verb:'เข้า',door:d.id,name:d.name});
  }else{
    add('exit','หน้าประตู',0,3.5,'ออก');
    if(where==='home'){add('sleep','เตียง',-1.9,-1.66,'นอน');add('closet','ตู้เสื้อผ้า',1.9)}
    else if(where==='shop')add('SHOP','เคาน์เตอร์ร้าน');
    else if(where==='hall')add('ORDERS','กระดานงาน');
    else if(where==='glass')add('HYBRID','โต๊ะผสมพันธุ์');
    else if(where==='library')add('ALMANAC','สมุดพืช');
    else add('note','สมุดเจ้าบ้าน');
    if(['ton','muang','rose','win','library'].includes(where))add('market','ตลาดชุมชน',-2,-1,'ซื้อ');
  }
  const paths=new Map<Stop,Point[]>();
  for(const npc of ids){
    const plan=schedule(npc,state.timePhase);
    if(where==='plaza'?plan.inside:!(plan.home===where && plan.inside))continue;
    const s:Stop={...(where==='plaza'?plan.start:{x:2,z:.4}),name:residents[npc][0],verb:'ทัก',npc};
    list.push(s);
    paths.set(s,where==='plaza'?route(s,plan.end):[]);
  }
  if(where==='plaza'){
    add('CREEK','สวนริมห้วย',11.5,8,'ข้ามไป');
    add('STALL','แผงขายทิศใต้',2.5,10,'เปิด');
    add('market','ตลาดชุมชน',8.62,-1.4,'ซื้อ');
    const basket=current(state,'basket');
    if(basket && !basket.progress && !list.some(s=>s.task==='basket'))add('basket','ตะกร้าริมสะพาน',9.5,0,'เก็บ');
  }
  return {list,paths};
}
function advance(p:Point,to:Point,step:number){
  const d=dist(p,to);
  if(d<=step){Object.assign(p,{x:to.x,z:to.z});return true}
  p.x+=(to.x-p.x)*step/d;p.z+=(to.z-p.z)*step/d;
  return false;
}
export default function Town(props:Props){
  const {state,paused,night}=props;
  const outside=state.locationId==='plaza';
  const [wide,zoom]=useState(false);
  const [active,set]=useState<number>();
  const input=useMemo(()=>new Direction(),[]);
  useEffect(()=>{input.stop();zoom(false)},[props.revision,input]);
  const {quality}=usePreferences();
  const low=quality==='low'||(quality==='auto'&&innerWidth<900);
  const site=useMemo(()=>stations(state),[props.revision,state.locationId,state.timePhase,state.board.basket]);
  const buttons=useRef<(HTMLButtonElement|null)[]>([]);
  const sign=useRef<HTMLOutputElement>(null);
  const aim=useRef<number|undefined>(undefined);
  const target=site.list[active??-1];
  useEffect(()=>{
    const target=props.destination;
    if(target){
      aim.current=site.list.findIndex(t=>target==='market'?t.task==='market':typeof target==='string'?t.door===target:t.npc===target.npc);
      zoom(false);props.arrive();
    }
  },[props.destination,outside,site]);
  useEffect(()=>{
    if(!state.soundEnabled||!outside)return;
    return soundFX.garden(night,state.weather==='RAINY');
  },[night,outside,state.soundEnabled,state.weather]);
  return <div className="town-scene absolute inset-0" data-wide={wide} data-town={state.locationId}>
    <div key={props.revision} className="town-fade"/>
    <Canvas orthographic dpr={low?.8:[.8,1.25]} gl={{antialias:true}} shadows={{type:T.PCFShadowMap}}>
      <Scene {...props} {...{site,buttons,input,wide,set,aim,sign}}/>
    </Canvas>
    {outside && state.weather==='RAINY' && <WeatherParticles season={state.season} weather="RAINY"/>}
    <output ref={sign} className="town-route" hidden/>
    {site.list.map((s,i)=><button key={s.name} ref={b=>{buttons.current[i]=b}} disabled={paused}
      data-stop={s.door??s.npc??s.task} data-focus={i===active} className={'town-stop'+(s.npc?' villager':'')}
      aria-label={'เดินไป'+s.name} onClick={()=>{aim.current=i;zoom(false)}}>{s.name}</button>)}
    {outside && <button className="town-zoom" onClick={()=>zoom(v=>!v)}>{wide?'ดูใกล้':'มองทั้งหมู่บ้าน'}</button>}
    {!paused && <GardenStick tray={false} input={input} focus={target&&{...target,id:active!}}/>}
  </div>
}
type Rig=ReturnType<typeof dressedFarmer>;
function animate(rig:Rig,p:Point,yaw:number,t:number,walk:boolean,outside:boolean){
  const bridge=outside && p.x>9.62 && p.x<12.98;
  rig.base.position.set(p.x,bridge?.26+.24*Math.cos((p.x-11.3)*.91):.14,p.z);
  rig.base.rotation.y=yaw;
  rig.update(t);
  rig.legs.forEach((leg,i)=>leg.rotation.x=walk?.58*Math.sin(t*13+i*Math.PI):0);
  rig.torso.position.y=.5+(walk?.045*Math.abs(Math.sin(t*13)):0);
}
function Scene({fail,revision,state,site,sign,buttons,input,wide,paused,set,aim,night,use}:Props & {
  sign:React.RefObject<HTMLOutputElement|null>;site:ReturnType<typeof stations>;buttons:React.RefObject<(HTMLButtonElement|null)[]>;input:Direction;
  wide:boolean;set:(i?:number)=>void;aim:React.MutableRefObject<number|undefined>;
}){
  const {camera,size,gl}=useThree(),location=state.locationId,outside=location==='plaza';
  const {quality}=usePreferences();
  const shadow=quality==='low'?512:quality==='medium'||(quality==='auto'&&size.width<900)?1024:2048;
  useEffect(()=>{
    const canvas=gl.domElement;
    canvas.addEventListener('webglcontextlost',fail);
    return ()=>canvas.removeEventListener('webglcontextlost',fail);
  },[gl,fail]);
  const pos=useMemo(()=>spawn(location,state.spawnId),[location,state.spawnId,revision]);
  const pet=useMemo(()=>({x:pos.x-.75,z:pos.z}),[pos]);
  const mochi=useMemo(bunny,[]);
  const farmer=useMemo(()=>dressedFarmer(state.avatar??undefined,true),[state.avatar]);
  // Keep the plaza on the same WebGL context during room visits.
  const breeze=useMemo(()=>({value:0}),[]);
  const plaza=useMemo(()=>village(night,state.season,breeze),[night,state.season,breeze]);
  const view=useMemo(()=>sightline(plaza),[plaza]);
  const interior=useMemo(()=>outside?null:room(location,night),[location,night]);
  const landscape=interior??plaza;
  const guests=useMemo(()=>Array.from(site.paths.keys(),s=>{
    const rig=dressedFarmer(residents[s.npc!][3],true);
    rig.tools.can.visible=false;
    return {s,near:false,wave:0,rig,act:occupation(s.npc!,rig)};
  }),[site]);
  const wheel=useMemo(()=>plaza.getObjectByName('wheel'),[plaza]);
  const mill=useMemo(()=>plaza.getObjectByName('sails'),[plaza]);
  const reduced=useMemo(()=>matchMedia('(prefers-reduced-motion: reduce)').matches,[]);
  const celebrating=useMemo(()=>new Set<Stop>(),[site]);
  const memory=useMemo(()=>({path:[] as Point[],zoom:1,x:pos.x,z:pos.z,
    pin:site.list.findIndex(s=>s.door===state.spawnId),focus:-2,goal:-1}),[pos,site,state.spawnId]);
  useEffect(()=>()=>release(plaza),[plaza]);
  useEffect(()=>()=>{if(interior)release(interior)},[interior]);
  useEffect(()=>()=>release(farmer.base),[farmer]);
  useEffect(()=>()=>release(mochi.base),[mochi]);
  useEffect(()=>()=>guests.forEach(g=>release(g.rig.base)),[guests]);
  const drops=useRef<T.InstancedMesh>(null);
  const bead=useMemo(()=>new T.Object3D(),[]);
  const point=useMemo(()=>new T.Vector3(),[]);
  useFrame(({clock},elapsed)=>{
    const dt=Math.min(.06,elapsed),t=reduced?0:clock.elapsedTime;
    if(outside && drops.current){
      breeze.value=t;
      for(let i=0;i<144;i++){
        const u=(t*(i<48?.86:1.15)+i*.618)%1,a=i%8*Math.PI/4;
        if(i<48){
          const r=.37+.96*u;
          bead.position.set(r*Math.sin(a),1.31+.42*Math.sin(u*Math.PI)-.68*u,r*Math.cos(a));
          bead.scale.set(.034,.064,.034);
        }else{
          const x=10.14+(i%16)*.155;
          if(i<96){
            bead.position.set(x,2.83-2.52*u*u,-11.76+.48*u);
            bead.scale.set(.026,.052+.146*u,.028);
          }else{
            bead.position.set(x+.097*Math.sin(a),.22+.42*Math.sin(u*Math.PI),-11.41+u*.94);
            bead.scale.setScalar(.025+.066*(1-u));
          }
        }
        bead.updateMatrix();drops.current.setMatrixAt(i,bead.matrix);
      }
      drops.current.instanceMatrix.needsUpdate=true;
      if(wheel)wheel.rotation.z=t*.39;
      if(mill)mill.rotation.z=-t*.31;
    }
    const m=memory,{list,paths}=site;
    const stop=()=>{m.path=[];m.goal=m.pin=-1};
    if(paused||input.interrupt){
      m.path=[];m.goal=-1;input.stop();input.interrupt=false;
    }
    const moving=!!(input.x||input.z);
    if(!paused && aim.current!==undefined){
      const i=aim.current,s=list[i];aim.current=undefined;
      if(s){
        stop();m.goal=i;
        const to=outside?s:{x:s.x,z:Math.min(3,Math.max(-1.25,s.z))};
        m.path=dist(pos,s)<=1.48?[]:route(pos,to,!outside);
        // Stand one pace away instead of walking into the host or door.
        while(m.path.length && dist(m.path.at(-2)??pos,s)<=1.07)m.path.pop();
      }
    }
    const step=dt*(outside?5.55:3.25);
    if(moving && !paused){
      stop();
      const factor=step/Math.max(1,Math.hypot(input.x,input.z));
      if(walkable({x:pos.x+input.x*factor,z:pos.z},!outside))pos.x+=input.x*factor;
      if(walkable({x:pos.x,z:pos.z+input.z*factor},!outside))pos.z+=input.z*factor;
      pos.yaw=Math.atan2(input.x,input.z);
    }else if(m.path.length){
      const next=m.path[0];pos.yaw=Math.atan2(next.x-pos.x,next.z-pos.z);
      let remaining=step;
      while(m.path.length && remaining>0){
        const node=m.path[0],gap=dist(pos,node);
        if(advance(pos,node,remaining))m.path.shift();
        remaining-=gap;
      }
    }
    if(!m.path.length && m.goal>=0){
      const s=list[m.goal];
      if(s.npc && dist(pos,s)>1.35){
        m.path=route(pos,s,!outside);
        while(m.path.length && dist(m.path.at(-2)??pos,s)<=1.07)m.path.pop();
      }
      if(!m.path.length){m.pin=m.goal;m.goal=-1;pos.yaw=Math.atan2(s.x-pos.x,s.z-pos.z)}
    }
    celebrating.clear();
    for(const guest of guests){
      const {s,rig}=guest;
      const path=paths.get(s)!;
      const next=path[0];
      const gap=dist(s,pos);
      const walking=next && !paused && gap>1.48;
      const fishing=s.npc==='saithan' && outside && s.x>12.6 && s.x<14.6;
      const yaw=gap<=1.48?Math.atan2(pos.x-s.x,pos.z-s.z):walking?Math.atan2(next.x-s.x,next.z-s.z):fishing?-Math.PI/2:.2;
      if(!paused && !guest.near && gap<=1.48){
        guest.near=true;
        guest.wave=reduced?0:1.24;
      }
      if(gap>2.3)guest.near=false;
      if(walking && advance(s,next,dt*1.36))path.shift();
      animate(rig,s,yaw,t,!!walking,outside);
      if(guest.act(t,dt,paused,reduced,!next && gap>1.48 && guest.wave===0,fishing,state.bonds[s.npc!])){
        celebrating.add(s);
        guest.wave=0;
      }else if(guest.wave>0){
        if(!paused)guest.wave=Math.max(0,guest.wave-dt);
        const lift=Math.min(1,guest.wave*4,(1.24-guest.wave)*4);
        rig.followHands(lift*(1.63+.34*Math.sin(guest.wave*14)));
        rig.emote(0,lift*.82);
      }
    }
    if(sign.current){
      const goal=list[m.goal];
      sign.current.hidden=!goal;
      if(goal){
        const direction=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(goal.z-pos.z,goal.x-pos.x)*4/Math.PI)+8)%8];
        const message=direction+' '+goal.name;
        if(sign.current.textContent!==message)sign.current.textContent=message;
      }
    }
    let best=-1,score=-Infinity;
    if(!paused && !m.path.length)list.forEach((s,i)=>{
      const d=dist(pos,s);
      const rank=(i===m.pin?10:0)-d+.38*((s.x-pos.x)*Math.sin(pos.yaw)+(s.z-pos.z)*Math.cos(pos.yaw))/(d||1);
      if(d<=1.48 && rank>score){score=rank;best=i}
    });
    if(m.focus!==best){m.focus=best;set(best<0?undefined:best)}
    if(input.use!==undefined){
      const i=input.use;input.use=undefined;
      if(typeof i==='number' && i===best && list[i]){
        input.stop();stop();use(list[i]);
      }
    }
    animate(farmer,pos,pos.yaw,t,moving||!!m.path.length,outside);
    if(dist(pet,pos)>.86)advance(pet,pos,dt*5.6);
    const onBridge=outside && pet.x>9.62 && pet.x<12.98;
    mochi.base.position.set(pet.x,onBridge?.26+.24*Math.cos((pet.x-11.3)*.91):.14,pet.z);
    mochi.ears.forEach((ear,i)=>ear.rotation.z=(i?1:-1)*(.43+.035*Math.sin(t*3.42)));
    mochi.update(t);
    const w=size.width,h=size.height;
    const scale=outside?(wide?Math.min(w/40,h/25):Math.min(w/12,h/10,Math.max(w/24,h/16))):Math.min(w/9.65,h/9.8);
    const damp=(a:number,b:number)=>reduced?b:T.MathUtils.damp(a,b,8,dt);
    const companion=list[best];
    const focus=outside && !wide && companion?.npc?companion:pos;
    m.x=damp(m.x,!outside||wide?0:T.MathUtils.clamp((pos.x+focus.x)/2,-16,16));
    m.z=damp(m.z,!outside||wide?0:(pos.z+focus.z)/2);
    m.zoom=damp(m.zoom,focus===pos?1:1.15);
    camera.layers.enable(1);
    camera.position.set(m.x,outside?29:25,m.z+29);camera.lookAt(m.x,.9,m.z);
    camera.zoom=scale*(wide?1:m.zoom);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    if(outside)view(farmer.base.position,mochi.base.position);
    const placed:{x:number;y:number;width:number}[]=[];
    list.forEach((s,i)=>{
      const el=buttons.current[i];if(!el)return;
      const facade=!!s.door;
      const aboveDoor=facade && !wide;
      point.set(s.x-(aboveDoor?.57:0),aboveDoor?3.04:facade?1.9:s.npc?(celebrating.has(s)?3.74:2.82):s.task==='exit'?.28:s.task==='market'&&outside?3.64:outside?.17:2.05,
        s.z+(facade?-.45:s.door?.89:0)).project(camera);
      const hidden=Math.abs(point.x)>1.05||Math.abs(point.y)>1.05 || (outside && (wide?s.npc:dist(pos,s)>5.85));
      if(el.hidden!==!!hidden)el.hidden=!!hidden;
      if(hidden)return;
      const width=s.name.length*8+26;
      const x=T.MathUtils.clamp((1+point.x)*w/2,width/2,w-width/2);
      let y=(1-point.y)*h/2;
      if(!wide){
        if(s.npc && Math.abs(s.x-pos.x)<1.4 && s.z>pos.z && s.z-pos.z<2)y-=Math.min(64,scale*.72);
        const top=w<600?194:138;
        if((s.npc||s.task==='market') && y<top && h>550)y=top;
        const initial=y;
        const direction=y<top+50?1:-1;
        for(let k=0;k<placed.length;k++){
          if(!placed.some(p=>Math.abs(p.x-x)<(p.width+width)/2 && Math.abs(p.y-y)<35))break;
          y=initial+direction*36*(k+1);
        }
        placed.push({x,y,width});
      }
      const transform='translate(-50%,-50%) translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
      if(el.style.transform!==transform)el.style.transform=transform;
    });
  });
  return <>
    <color attach="background" args={[night?'#232145':outside?'#86b075':'#705156']}/>
    <hemisphereLight intensity={night?.92:1.86} color={night?'#b4bcff':'#fff9ef'} groundColor={night?'#8463b8':'#ffd59d'}/>
    <directionalLight position={[-7,14,6]} intensity={night?.79:2.04} color={night?'#a7acff':'#fff0d4'} castShadow
      key={shadow} shadow-mapSize={[shadow,shadow]} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={21} shadow-camera-bottom={-21} shadow-normalBias={.035} shadow-bias={-.00012}/>
    {night && outside && <pointLight position={[11.3,2.8,-10.6]} intensity={11} distance={5.8} color="#69eaff"/>}
    {night && outside && [[-8,-4],[5,-3],[6,7],[-6,7],[11,0],[-2,-5]].map(([x,z])=>
      <pointLight key={x} position={[x,1.9,z]} intensity={9} distance={6} color="#ffad46"/>)}
    {!outside && [-1,1].map(s=><pointLight key={s} position={[s*3.24,2.6,-2.22]} intensity={night?8:3} distance={5.4} color={night?'#ffac5e':'#ffebbc'}/>)}
    {night && <pointLight position={[0,3,0]} intensity={outside?14:10} distance={8} color="#ffb349"/>}
    {outside && <instancedMesh ref={drops} args={[undefined,undefined,144]} frustumCulled={false}>
      <sphereGeometry args={[1,6,5]}/><meshBasicMaterial color="#bdffff"/>
    </instancedMesh>}
    {outside && site.list.some(s=>s.task==='basket') && <group position={[9.5,.36,0]}>
      <mesh><cylinderGeometry args={[.36,.27,.42,10]}/><meshStandardMaterial color="#cb7637"/></mesh>
      <mesh position={[0,.23,0]}><torusGeometry args={[.27,.04,6,18]}/><meshStandardMaterial color="#ffe099"/></mesh>
    </group>}
    <primitive key={landscape.uuid} object={landscape}/>
    <primitive object={farmer.base} scale={.69} onUpdate={()=>{farmer.tools.can.visible=false}}/>
    <primitive object={mochi.base} scale={.69}/>
    {guests.map(({s,rig})=><primitive object={rig.base} key={s.name} scale={.62}/>)}
  </>
}
