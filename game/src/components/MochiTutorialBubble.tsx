import {useEffect,useState} from 'react';
import {PetSprite} from './StorybookArt';
import {places} from '../game/village';
import {CROP_MAP,findHybridRecipe} from '../game/data';
import {computeSellAllPlan} from '../game/engine';
import type {GameState} from '../game/types';
import type {Tip} from '../game/lessons';

interface Props{
  world:boolean;state:GameState;info:Tip;onGo:()=>void;onSkip:()=>void;onFriends:()=>void;onAlmanac:()=>void;
}
const labels={harvest:'เก็บเกี่ยว',hoe:'พรวนดิน',plant:'ปลูก',water:'รดน้ำ',sleep:'เข้านอน',sell:'ขายผัก',breed:'ผสมพันธุ์',buy:'ซื้อเมล็ด',friends:'สำเร็จแล้ว',done:'จบ'};
export function MochiTutorialBubble({world,state,info,onGo,onSkip,onFriends,onAlmanac}:Props){
  const [compact]=useState(()=>matchMedia('(max-width:640px), (max-height:520px)'));
  const [mini,fold]=useState(compact.matches);
  useEffect(()=>{
    const resize=()=>fold(compact.matches);
    compact.addEventListener('change',resize);
    return ()=>compact.removeEventListener('change',resize);
  },[compact]);
  const [practice,train]=useState(-1);
  const {step,place,index,tool,seed}=info;
  const there=step==='sleep'||state.locationId===place,finished=step==='friends';
  const ready=tool && tool===state.activeTool && (!seed || seed===state.selectedSeedId);
  const message=!there&&!finished&&world&&state.locationId==='plaza'
    ?'ไปที่'+places[place][0]+' แล้วแตะปุ่มเข้าที่หน้าประตูหรือกด E'
    :!there&&!finished?'ไปที่'+places[place][0]+' เพื่อ'+labels[step]+'กันนะ':info.message;
  const proof=state.lesson.proof;
  return <aside className="coach" aria-label="โมจิแนะนำ">
    <button className="coach-face" aria-expanded={!mini} aria-label={mini?'เปิดคำแนะนำโมจิ':'ย่อคำแนะนำโมจิ'} onClick={()=>fold(!mini)}><PetSprite petId="mochi" size={mini?30:38}/>{mini&&<span>โมจิ · {labels[step]} ▾</span>}</button>
    {!mini && <div className="coach-card">
      <div className="flex justify-between items-center gap-2">
        <b>โมจิ · {labels[step]}</b>
        <span>{proof.sell?'✓':'○'} ขาย　{proof.breed?'✓':'○'} ผสม</span>
        <button onClick={onSkip}>{finished?'จบ':'ข้าม'}</button>
      </div>
      <p role="status">{message}</p>
      {there&&place==='garden'&&!state.rewards.petTip&&<div className="text-xs text-rose-800">แตะตัวโมจิในสวนเพื่อลูบหัว รับ ♥ และให้ช่วยรดน้ำ วันละครั้งต่อตัว</div>}
      <div className="flex gap-2 flex-wrap items-center">
        {ready && index!==undefined && there?<strong>แตะแปลง {index+1}{world?' หรือเดินเข้าใกล้แล้วแตะปุ่มทำงาน':''}</strong>:
          <button className="coach-go" onClick={onGo}>{finished&&there?'รับงาน':there?(tool?'เลือก':'')+labels[step]:'ไป'+places[place][0]}</button>}
        {finished && <><button onClick={onAlmanac}>ดูสมุดพืช</button><button onClick={onFriends}>ทักเพื่อน</button></>}
        {step==='buy' && <button onClick={()=>train(0)}>แปลงฝึก</button>}
      </div>
      {step==='buy' && practice>=0 && <Practice state={state} stage={practice} set={train}/>}
    </div>}
  </aside>
}

// Borrowed stock never enters the live action dispatcher or the save.
function Practice({state,stage,set}:{state:GameState;stage:number;set:(n:number)=>void}){
  const borrowed={normal:1,golden:0};
  const sample={...state,board:{},harvested:{radish:borrowed,carrot:borrowed,strawberry:borrowed}};
  const plan=computeSellAllPlan(sample,{trainingPair:true,keepForOrders:false,keepOneForBreeding:false});
  const result=findHybridRecipe('carrot','strawberry')!;
  return <div className="mt-2 border-t pt-2">ของยืม · ไม่คิดคะแนนหรือโอนของเข้าสวน
    <p>{['แปลงว่าง','ดินพร้อมปลูก','ต้นอ่อน','ผ่านไปสองวันแล้ว','มีหัวไชเท้าและสตรอว์เบอร์รียืมไว้ด้วย','เลือกคู่ผสมให้แครอท','ลองใหม่อีกทีนะ คู่นี้ได้ปุ๋ย'][stage]}</p>
    {stage<5?<button className="coach-go" onClick={()=>set(stage+1)}>
      {['พรวนดิน','ปลูกแครอท','รดน้ำทุกวัน','เก็บแครอท','ลองขายหัวไชเท้า +'+plan.totalEarned][stage]}</button>:
      stage<7?<><button onClick={()=>set(6)}>ฟักทอง</button><button onClick={()=>set(7)}>สตรอว์เบอร์รี</button></>:
      <p>ฝึกสำเร็จ ได้ {CROP_MAP[result.id].nameTh}</p>}
    <button onClick={()=>set(-1)}>กลับสวนจริง</button>
  </div>
}
