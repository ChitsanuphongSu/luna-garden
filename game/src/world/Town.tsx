import {SceneSlot} from './WorldCanvas';
import {Ground,useWalkGuide} from './WalkGuide';
import {crowd} from './crowd';
import {frameBudget,villageScale} from './frameBudget';
import {gathering} from '../game/village';
import {today} from '../game/stories';
import {KitchenLife} from './KitchenLife';
import {stations as kitchenStations,workplace} from './kitchen';
import {CROP_MAP} from '../game/data';
import {CreekBar,CreekLife} from './CreekLife';
import {counter,pot,riverside,parcel} from './creekModels';
import {center} from './models';
import {customers,recipes,type Recipe} from '../game/business';
import type {ToolId,PlotActionEffect} from '../game/types';
import {usePreferences,useReducedMotion} from '../game/preferences';
import {current} from '../game/lessons';
import {useFrame,useThree} from '@react-three/fiber';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import * as T from 'three';
import {Direction,GardenStick} from './GardenStick';
import {occupation} from './residentLife';
import {sightline} from './sightline';
import {batchFacades,village,room} from './townModels';
import {compactTown,dressedFarmer,release,bunny} from './models';
import {dist,doors,ids,route,schedule,spawn,walkable,type Destination,type Villager,type Door,type Point} from '../game/village';
import type {GameState,ModalTab} from '../game/types';
import {residents} from '../game/residents';
import {WeatherParticles} from '../components/scene/WeatherParticles';
import {soundFX} from '../game/sound';

export type Stop=Point & {dish?:Recipe;tile?:number;name:string;verb:string;door?:Door;npc?:Villager;task?:ModalTab|'festival'|'enterKitchen'|'sleep'|'closet'|'exit'|'note'|'basket'|'market'};
type Props={effects:PlotActionEffect[];message?:string;tool:(t:ToolId)=>void;seed:(id:string)=>void;revision:number;state:GameState;paused:boolean;weather:GameState['weather'];night:boolean;destination?:Destination;arrive:()=>void;use:(s:Stop)=>void};
export function stations(state:GameState){
  const where=state.locationId;
  const list:Stop[]=[];
  const add=(task:Stop['task'],name:string,x=0,z=-1.66,verb='ใช้')=>list.push({x,z,task,name,verb});
  const paths=new Map<Stop,Point[]>();
  if(where==='kitchen'){
    add('exit','สวนริมห้วย',0,3.5,'ออก');
    for(const station of kitchenStations)list.push({...station,z:-1.62,verb:'เลือกสูตร'});
    return {list,paths};
  }
  if(where==='creek'){
    add('exit','กลับหมู่บ้าน',-7.5,3.5,'ข้ามสะพาน');
    add('enterKitchen','โรงครัว',counter.x,counter.z,'เข้า');
    for(const tile of state.business.plots){
      const [x,z]=center(tile,false);
      list.push({x,z,name:'แปลง '+(tile.index+1),tile:tile.index,verb:'ทำสวน'});
    }
    return {list,paths};
  }
  if(where==='plaza'){
    if(today(state))add('festival','งานที่น้ำพุ',0,2.2,'ร่วมงาน');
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
  const buyers=customers(state.business,state.day);
  for(const npc of ids){
    const buyer=buyers.find(b=>b.npc===npc);
    const plan=schedule(npc,state.timePhase,!!gathering(state));
    if(where==='plaza'?plan.inside&&!buyer:!(plan.home===where && plan.inside))continue;
    const s:Stop={...(where==='plaza'?plan.start:{x:2,z:.4}),name:residents[npc][0],verb:'ทัก',npc};
    list.push(s);
    paths.set(s,where==='plaza'?route(s,buyer?{x:[4,1,2.5][buyer.slot],z:9.5}:plan.end):[]);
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
  const creek=state.locationId==='creek';
  const outside=state.locationId==='plaza';
  const [wide,zoom]=useState(false);
  const [active,set]=useState<number>();
  const input=useMemo(()=>new Direction(),[]);
  useEffect(()=>{input.stop();zoom(false)},[props.revision,input]);
  const {quality}=usePreferences();
  const [initialScale,setLimit]=useState(()=>villageScale(innerWidth,innerHeight,navigator.maxTouchPoints>0));
  useEffect(()=>{
    const resize=()=>setLimit(villageScale(innerWidth,innerHeight,navigator.maxTouchPoints>0));
    window.addEventListener('resize',resize);
    return ()=>window.removeEventListener('resize',resize);
  },[]);
  const [scale,setScale]=useState(initialScale);
  const low=quality==='low'||(quality==='auto'&&innerWidth<900&&initialScale===1);
  // Rain over the illuminated plaza adds transparent overdraw on top of
  // eight local lights. Reserve fill rate before the first camera pan.
  const density=night&&props.weather==='RAINY'?.7:low?.8:1;
  const orders=customers(state.business,state.day).map(b=>b.npc+b.lot.jobId).join(',');
  const site=useMemo(()=>stations(state),[props.revision,state.locationId,state.day,state.weather,creek?'':state.timePhase,state.board.basket,orders]);
  const buttons=useMemo(()=>({current:[] as (HTMLButtonElement|null)[]}),[site]);
  const sign=useRef<HTMLOutputElement>(null);
  const aim=useMemo(()=>({current:undefined as number|undefined}),[site]);
  const target=site.list[active??-1];
  function bedName(i:number){
    const p=state.business.plots[i];
    return 'แปลง '+(i+1)+' '+(p.cropId?CROP_MAP[p.cropId].nameTh:p.tilled?'พร้อมปลูก':'ดินว่าง')+(p.watered?' รดแล้ว':'');
  }
  useEffect(()=>{
    const target=props.destination;
    if(target){
      aim.current=site.list.findIndex(t=>target==='market'?t.task==='market':typeof target==='string'?t.door===target:t.npc===target.npc);
      zoom(false);props.arrive();
    }
  },[props.destination,outside,site]);
  useEffect(()=>{
    if(!state.soundEnabled||(!outside&&!creek))return;
    return soundFX.garden(night,props.weather==='RAINY');
  },[night,outside,creek,state.soundEnabled,props.weather]);
  return <div className="town-scene absolute inset-0" data-wide={wide} data-town={state.locationId}>
    <Ground key={'ground-'+props.revision} input={input} paused={paused}/>
    <div key={props.revision} className="town-fade"/>
    <SceneSlot frameloop={paused?'demand':'always'} dpr={quality==='auto'&&outside?density*scale:low?.8:[.8,1.25]}>
      <Scene initialScale={initialScale} setScale={setScale} {...props} {...{site,buttons,input,wide,set,aim,sign}}/>
    </SceneSlot>
    {(outside||creek)&&(props.weather==='RAINY'||night&&props.weather==='STARFALL')&&
      <WeatherParticles season={state.season} weather={props.weather}/>}
    <output ref={sign} className="town-route" hidden/>
    {site.list.map((s,i)=><button key={s.name} ref={b=>{buttons.current[i]=b}} disabled={paused}
      data-stop={s.door??s.npc??s.dish??s.task??s.tile} data-tile={s.tile} data-focus={i===active} className={'town-stop'+(s.npc?' villager':'')}
      aria-label={'เดินไป'+(s.tile!==undefined?bedName(s.tile):s.name)} onClick={()=>{aim.current=i;zoom(false)}}>{s.tile===undefined?s.name:state.business.plots[s.tile]?.quality==='golden'?'★':s.tile+1}</button>)}
    {outside && <button className="town-zoom" onClick={()=>zoom(v=>!v)}>{wide?'ดูใกล้':'มองทั้งหมู่บ้าน'}</button>}
    {creek&&!paused&&<CreekBar {...props}/>}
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
function Scene({initialScale,setScale,weather,effects,revision,state,site,sign,buttons,input,wide,paused,set,aim,night,use}:Props & {
  initialScale:number;
  setScale:(scale:number)=>void;
  sign:React.RefObject<HTMLOutputElement|null>;site:ReturnType<typeof stations>;buttons:React.RefObject<(HTMLButtonElement|null)[]>;input:Direction;
  wide:boolean;set:(i?:number)=>void;aim:React.MutableRefObject<number|undefined>;
}){
  const {camera,size}=useThree(),location=state.locationId,outside=location==='plaza';
  useLayoutEffect(()=>{
    camera.far=1000;
    camera.updateProjectionMatrix();
    return ()=>{camera.layers.set(0)};
  },[camera]);
  const insideKitchen=location==='kitchen';
  const creek=location==='creek',terrain=creek?'creek':!outside;
  const {guide,visual}=useWalkGuide(input);
  const height=useMemo(()=>(x:number)=>creek&&x< -5.35?.23+.18*Math.cos((x+7.45)*.74):
    outside&&x>9.62&&x<12.98?.26+.24*Math.cos((x-11.3)*.91):.14,[outside,creek]);
  const {quality}=usePreferences();
  const compact=quality!=='high';
  const budget=useMemo(()=>frameBudget(initialScale),[quality,outside,initialScale]);
  useEffect(()=>setScale(initialScale),[budget,setScale,initialScale]);
  const shadow=quality==='low'?512:quality==='high'?2048:1024;
  const sun=useRef<T.DirectionalLight>(null);
  const pos=useMemo(()=>spawn(location,state.spawnId),[location,state.spawnId,revision]);
  const pet=useMemo(()=>({x:pos.x-.75,z:pos.z}),[pos]);
  const mochi=useMemo(bunny,[]);
  const farmer=useMemo(()=>{
    const rig=dressedFarmer(state.avatar??undefined,true);
    if(compact&&outside)compactTown(rig.base);
    return rig;
  },[state.avatar,compact,outside]);
  // Keep the plaza on the same WebGL context during room visits.
  const breeze=useMemo(()=>({value:0}),[]);
  const party=outside&&gathering(state);
  const event=party==='stars'?undefined:today(state)?.trigger;
  const joined=state.journal.cards.includes(today(state)?.storyId??'');
  const plaza=useMemo(()=>{
    if(creek||insideKitchen)return new T.Group();
    const scene=village(night,state.season,breeze,event,joined,compact);
    return compact?batchFacades(compactTown(scene)):scene;
  },[compact,event,joined,creek,insideKitchen,night,state.season,breeze]);
  const interior=useMemo(()=>location==='plaza'?null:location==='creek'?riverside(night,state.season,breeze):room(location,night),[location,night,state.season,breeze]);
  const landscape=interior??plaza;
  // The fixed plaza sun sees static buildings. People use contact shadows
  // and the wind shader affects the colour pass only. Keep animated wheel
  // shadows on manual medium/high, cache the silhouettes on auto/low.
  const shadowAt=useRef(-Infinity);
  useLayoutEffect(()=>{shadowAt.current=-Infinity},[landscape,quality,night]);
  const scenery=creek?landscape:plaza;
  const view=useMemo(()=>sightline(scenery,compact&&!creek),[scenery,compact,creek]);
  const guests=useMemo(()=>Array.from(site.paths.keys(),s=>{
    const order=outside?customers(state.business,state.day).find(b=>b.npc===s.npc):undefined;
    const rig=dressedFarmer(residents[s.npc!][3],true);
    if(compact&&outside)compactTown(rig.base);
    rig.tools.can.visible=false;
    const gift=order?parcel(order.lot.recipeId):undefined;
    if(gift){
      gift.position.set(0,1.05,.82);gift.visible=false;
      rig.base.add(gift);
    }
    return {s,order,gift,shopping:0,near:false,wave:0,rig,act:occupation(s.npc!,rig)};
  }),[site,compact,outside]);
  const residentsBatch=useMemo(()=>compact&&outside?crowd(guests.map(({rig})=>{
    rig.base.scale.setScalar(.62);
    return rig.base;
  })):null,[guests,compact,outside]);
  useEffect(()=>()=>residentsBatch?.dispose(),[residentsBatch]);
  const wheel=useMemo(()=>plaza.getObjectByName('wheel'),[plaza]);
  const mill=useMemo(()=>plaza.getObjectByName('sails'),[plaza]);
  const reduced=useReducedMotion();
  const celebrating=useMemo(()=>new Set<Stop>(),[site]);
  const cooking=useMemo(()=>({remaining:0,recipe:undefined as Recipe|undefined,approach:false}),[pos]);
  const newest=state.business.lots.filter(l=>l.status==='cooking').at(-1);
  const previousJob=useRef(newest?.jobId);
  const memory=useMemo(()=>({path:[] as Point[],zoom:1,angle:0,x:pos.x,z:pos.z,
    pin:site.list.findIndex(s=>s.door===state.spawnId),focus:-2,goal:-1}),[pos,site,state.spawnId]);
  useEffect(()=>{
    if((creek||insideKitchen)&&newest&&newest.jobId!==previousJob.current){
      cooking.approach=true;
      cooking.recipe=newest.recipeId;
      memory.path=insideKitchen?route(pos,workplace(newest.recipeId).stand,true):route(pos,counter,'creek');
      memory.goal=memory.pin=-1;
    }
    previousJob.current=newest?.jobId;
  },[creek,insideKitchen,newest,cooking,memory,pos]);
  useEffect(()=>()=>release(plaza),[plaza]);
  useEffect(()=>()=>{if(interior)release(interior)},[interior]);
  useEffect(()=>()=>release(farmer.base),[farmer]);
  useEffect(()=>()=>release(mochi.base),[mochi]);
  useEffect(()=>()=>guests.forEach(g=>release(g.rig.base)),[guests]);
  const drops=useRef<T.InstancedMesh>(null);
  const bead=useMemo(()=>new T.Object3D(),[]);
  const point=useMemo(()=>new T.Vector3(),[]);
  const labels=useMemo(()=>site.list.map(s=>({x:NaN,y:NaN,width:s.tile!==undefined?44:Math.max(44,s.name.length*8+26)})),[site]);
  const placed=useMemo(()=>labels.slice(),[labels]);
  useFrame(({clock},elapsed)=>{
    const dt=Math.min(.06,elapsed),t=reduced?0:clock.elapsedTime;
    if(sun.current&&quality!=='high'&&outside&&clock.elapsedTime>=shadowAt.current){
      sun.current.shadow.needsUpdate=true;
      shadowAt.current=quality==='medium'?clock.elapsedTime+.35:Infinity;
    }
    if(creek)breeze.value=t;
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
      if(!cooking.approach||paused){m.path=[];m.goal=-1}input.stop();input.interrupt=false;
    }
    const moving=!!(input.x||input.z);
    if(aim.current!==undefined||input.use!==undefined)input.cancelTap();
    if(guide.cancelled)stop();
    const hit=guide.read(camera,.14,farmer.base);
    if(hit){
      stop();
      m.path=route(pos,hit,terrain,true);
    }
    if(hit||moving||aim.current!==undefined||paused||input.use!==undefined){
      cooking.approach=false;cooking.remaining=0;
    }
    if(!paused && aim.current!==undefined){
      const i=aim.current,s=list[i];aim.current=undefined;
      if(s){
        stop();m.goal=i;
        const to=outside||creek?s:{x:s.x,z:Math.min(3,Math.max(-1.25,s.z))};
        m.path=dist(pos,s)<=1.48?[]:route(pos,to,terrain);
        // Stand one pace away instead of walking into the host or door.
        while(m.path.length && dist(m.path.at(-2)??pos,s)<=1.07)m.path.pop();
      }
    }
    const step=dt*(outside?5.55:3.25);
    if(moving && !paused){
      stop();
      const factor=step/Math.max(1,Math.hypot(input.x,input.z));
      if(walkable({x:pos.x+input.x*factor,z:pos.z},terrain))pos.x+=input.x*factor;
      if(walkable({x:pos.x,z:pos.z+input.z*factor},terrain))pos.z+=input.z*factor;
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
      if(!m.path.length){
        m.pin=m.goal;m.goal=-1;pos.yaw=Math.atan2(s.x-pos.x,s.z-pos.z);
        if(s.tile!==undefined&&dist(pos,s)<=1.48)use(s);
      }
    }
    const spot=insideKitchen&&cooking.recipe?workplace(cooking.recipe):undefined;
    if(cooking.approach&&!m.path.length){
      cooking.approach=false;
      if(dist(pos,spot?.stand??counter)<.5){
        cooking.remaining=reduced?1.3:3.4;
        const target=spot?.work??pot;
        pos.yaw=Math.atan2(target.x-pos.x,target.z-pos.z);
      }
    }
    cooking.remaining=Math.max(0,cooking.remaining-dt);
    celebrating.clear();
    for(const guest of guests){
      const {s,rig}=guest;
      const path=paths.get(s)!;
      const next=path[0];
      const gap=dist(s,pos);
      const buying=guest.order&&guest.shopping<4.5;
      const returning=guest.order&&guest.shopping>=4.5&&guest.shopping<6&&!!next;
      const walking=next && !paused && (buying||returning||gap>1.48);
      const fishing=s.npc==='saithan' && outside && s.x>12.6 && s.x<14.6;
      const turn=T.MathUtils.smoothstep(guest.shopping,1.05,1.67);
      const yaw=returning?Math.atan2(next.x-s.x,next.z-s.z):buying?(next?Math.atan2(next.x-s.x,next.z-s.z):T.MathUtils.lerp(Math.atan2(2.5-s.x,-1),s.x>2.5?-.5:.5,turn)):gap<=1.48?Math.atan2(pos.x-s.x,pos.z-s.z):walking?Math.atan2(next.x-s.x,next.z-s.z):fishing?-Math.PI/2:.2;
      if(!paused && !guest.near && gap<=1.48){
        guest.near=true;
        guest.wave=reduced?0:1.24;
      }
      if(gap>2.3)guest.near=false;
      if(walking && advance(s,next,dt*(buying?2.65:1.36)))path.shift();
      animate(rig,s,yaw,t,!!walking,outside);
      if(buying&&!next&&!paused){
        guest.shopping+=dt;
        if(guest.shopping>=4.5){
          const plan=schedule(s.npc!,state.timePhase,!!party);
          path.push(...route(s,plan.inside?plan.start:plan.end));
          rig.followHands();
        }
      }
      if(returning&&!paused)guest.shopping+=dt;
      if(guest.gift)guest.gift.visible=guest.shopping>=1.6&&(guest.shopping<4.5||!!returning);
      if(guest.act(t,dt,paused,reduced,!party && !buying && !next && gap>1.48 && guest.wave===0,fishing,state.bonds[s.npc!])){
        celebrating.add(s);
        guest.wave=0;
      }else if(buying&&!next){
        guest.wave=0;
        const lift=reduced?0:Math.sin(Math.min(1,guest.shopping/1.6)*Math.PI);
        rig.neck.rotation.x+=.24*lift;
        rig.followHands(.84*lift+.45*turn);
        if(guest.order?.favorite&&!reduced&&guest.shopping>1.6){
          rig.base.position.y+=.18*Math.max(0,Math.sin((guest.shopping-1.6)*7));
        }
        rig.emote(0,guest.shopping>=1.6?1:0,.38);
      }else if(guest.wave>0){
        if(!paused)guest.wave=Math.max(0,guest.wave-dt);
        const lift=Math.min(1,guest.wave*4,(1.24-guest.wave)*4);
        rig.followHands(lift*(1.63+.34*Math.sin(guest.wave*14)));
        rig.emote(0,lift*.82);
      }else if(party&&!next){
        rig.base.rotation.y=gap<1.48?yaw:Math.atan2(-s.x,-s.z);
        const beat=reduced?0:Math.sin(t*3+s.x);
        const stars=party==='stars';
        const cheers=party==='birthday'||state.season==='AUTUMN';
        rig.neck.rotation.x+=stars?-.35:.14*beat;
        rig.torso.rotation.z+=beat*(stars?.02:.08);
        rig.followHands(stars?.44:cheers?1.32+.36*beat:.6+.54*beat);
        rig.emote(0,joined?.94:.56);
        if(joined&&cheers&&!reduced)rig.base.position.y+=.13*Math.max(0,beat);
      }
    }
    if(sign.current){
      const goal=list[m.goal];
      const serving=guests.find(g=>g.shopping>0&&g.shopping<4.5&&dist(pos,g.s)<8);
      const info=cooking.remaining&&cooking.recipe?'กำลังทำ'+recipes[cooking.recipe].name:
        serving?.order?serving.s.name+(serving.shopping<1.6?' กำลังเลือก':' จอง')+recipes[serving.order.lot.recipeId].name+(serving.order.favorite?' ♥':''):'';
      const hide=!goal&&!info;
      if(sign.current.hidden!==hide)sign.current.hidden=hide;
      if(!goal&&sign.current.textContent!==info)sign.current.textContent=info;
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
    if(creek&&pos.x< -5.35)farmer.base.position.y=.23+.18*Math.cos((pos.x+7.45)*.74);
    const onBridge=outside && pet.x>9.62 && pet.x<12.98;
    mochi.base.position.set(pet.x,onBridge?.26+.24*Math.cos((pet.x-11.3)*.91):.14,pet.z);
    if(creek&&pet.x< -5.35)mochi.base.position.y=.23+.18*Math.cos((pet.x+7.45)*.74);
    mochi.ears.forEach((ear,i)=>ear.rotation.z=(i?1:-1)*(.43+.035*Math.sin(t*3.42)));
    mochi.update(t);
    const w=size.width,h=size.height;
    const scale=creek?Math.min(w/10.8,h/10.8,Math.max(w/19,h/15)):outside?(wide?Math.min(w/40,h/25):Math.min(w/12,h/10,Math.max(w/24,h/16))):Math.min(w/9.65,h/9.8);
    const damp=(a:number,b:number)=>reduced?b:T.MathUtils.damp(a,b,8,dt);
    const companion=list[best];
    const focus=outside && !wide && companion?.npc?companion:pos;
    if(!insideKitchen)m.x=damp(m.x,creek?(cooking.remaining?-1.25:T.MathUtils.clamp(pos.x,-4,3)):!outside||wide?0:T.MathUtils.clamp((pos.x+focus.x)/2,-16,16));
    if(!insideKitchen)m.z=damp(m.z,creek?(cooking.remaining?-1.22:T.MathUtils.clamp(pos.z,-1.35,w>h?1.95:3)):!outside||wide?0:(pos.z+focus.z)/2);
    m.zoom=damp(m.zoom,cooking.remaining?1.85:focus===pos?1:1.15);
    camera.layers.enable(1);
    if(insideKitchen){
      const zoom=spot&&cooking.remaining;
      m.x=damp(m.x,zoom?spot!.work.x-.43:0);
      m.z=damp(m.z,zoom?-1.32:0);
    }
    m.angle=damp(m.angle,insideKitchen&&cooking.remaining?21:0);
    // The overview is temporary. Keep the current buffer through zooming
    // and avoid carrying its higher draw cost back to normal walking.
    if(quality==='auto'&&outside&&!wide&&!paused&&!document.hidden){
      const panning=Math.abs(camera.position.x-m.x)>.001||Math.abs(camera.position.z-m.z-29)>.001;
      const zooming=Math.abs(camera.zoom-scale*m.zoom)>.001;
      const next=budget(elapsed,moving||m.path.length>0||panning||zooming);
      if(next!==undefined)setScale(next);
    }
    camera.position.set(m.x+m.angle,outside?29:25,m.z+29);camera.lookAt(m.x,.9,m.z);
    camera.zoom=scale*(wide?1:m.zoom);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    guide.draw(camera,size,pos,m.path,t,height);
    if(outside||creek)view(farmer.base.position,mochi.base.position);
    // Cull whole rigs beyond the camera instead of testing every outfit part.
    for(const guest of guests){
      point.copy(guest.rig.base.position);
      point.y+=1;
      point.project(camera);
      guest.rig.base.visible=Math.abs(point.x)<1+3*camera.zoom/w&&Math.abs(point.y)<1+4*camera.zoom/h;
    }
    let count=0;
    list.forEach((s,i)=>{
      const el=buttons.current[i];if(!el)return;
      const facade=!!s.door;
      const aboveDoor=facade && !wide;
      point.set(s.x-(aboveDoor?.57:0),aboveDoor?3.04:facade?1.9:s.npc?(celebrating.has(s)?3.74:2.82):creek?s.tile!==undefined?.49:s.task==='enterKitchen'?2.76:.48:s.task==='exit'?.28:s.task==='market'&&outside?3.64:outside?.17:2.05,
        s.z+(facade?-.45:s.door?.89:0)).project(camera);
      const hidden=cooking.remaining>0||Math.abs(point.x)>1.05||Math.abs(point.y)>1.05 || (outside && !s.npc && !wide && dist(pos,s)>5.85);
      if(el.hidden!==!!hidden)el.hidden=!!hidden;
      if(hidden)return;
      const slot=labels[i],width=slot.width;
      const x=T.MathUtils.clamp((1+point.x)*w/2,width/2,w-width/2);
      let y=(1-point.y)*h/2;
      if(s.tile!==undefined){
        const status=state.business.plots[s.tile];
        const shade=Math.abs(pos.x-s.x)<.75 && s.z<=pos.z+.45 && s.z>=pos.z-2.15 ? '0.15':'1';
        if(el.style.opacity!==shade)el.style.opacity=shade;
        const wet=status.watered?'yes':'no';
        if(el.dataset.wet!==wet)el.dataset.wet=wet;
      }
      if(s.task==='festival'&&!wide)y+=Math.min(66,scale*1.14);
      if(insideKitchen&&s.dish)y=Math.max(y,w<650?196:127);
      if((!wide||s.npc)&&s.tile===undefined){
        if(creek&&s.task==='enterKitchen'){
          const belowNav=h<490?132:w<650?201:144;
          y=Math.max(y,x<355?belowNav:h<490?85:130);
        }
        if(s.npc && Math.abs(s.x-pos.x)<1.4 && s.z>pos.z && s.z-pos.z<2)y-=Math.min(64,scale*.72);
        const top=w<600?194:138;
        if((s.npc||s.task==='market') && y<top && h>550)y=top;
        const direction=y<top+50?1:-1;
        for(let k=0;k<count;){
          const p=placed[k++];
          if(Math.abs(p.x-x)<(p.width+width)/2 && Math.abs(p.y-y)<46){
            y+=direction*46;
            k=0;
          }
        }
        placed[count++]=slot;
      }
      const left=Math.round(x),top=Math.round(y);
      if(slot.x!==left||slot.y!==top){
        slot.x=left;slot.y=top;
        el.style.transform='translate(-50%,-50%) translate('+left+'px,'+top+'px)';
      }
    });
  },-1);
  return <>
    {visual}
    {insideKitchen&&<KitchenLife {...{farmer,cooking,reduced}}/>}
    {creek&&<CreekLife {...{state,farmer,mochi,effects,breeze,paused,reduced,cooking}}/>}
    {creek&&night&&<pointLight position={[-1,2,-1]} intensity={11} distance={6} color="#ffa758"/>}
    <color attach="background" args={[night?'#232145':outside?'#86b075':'#705156']}/>
    <hemisphereLight intensity={night?.92:1.86} color={night?'#b4bcff':'#fff9ef'} groundColor={night?'#8463b8':'#ffd59d'}/>
    <directionalLight ref={sun} shadow-autoUpdate={!outside||quality==='high'} position={[-7,14,6]} intensity={night?.79:weather==='RAINY'?1.06:weather==='CLOUDY'?1.42:2.04} color={night?'#a7acff':weather==='RAINY'?'#c4deff':'#fff0d4'} castShadow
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
    {residentsBatch?<primitive object={residentsBatch.group}/>:guests.map(({s,rig})=><primitive object={rig.base} key={s.name} scale={.62}/>)}
  </>
}
