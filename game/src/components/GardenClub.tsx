import {useState} from 'react';
import {Sprout} from 'lucide-react';
import {themes,fee,batch,expressFee,expressBatch,nurseryChoice} from '../game/gardenClub';
import type {Claim} from '../game/rewards';
import type {GameState} from '../game/types';
import {HYBRID_CROPS} from '../game/data';
import './gardenClub.css';

type Props={state:GameState;claim:Claim};
const money=(n:number)=>n.toLocaleString('en-US');

export function Nursery({state,claim}:Props){
  const {club,date}=state.rewards;
  const crop=nurseryChoice(state);
  const pending=HYBRID_CROPS.filter(c=>!state.almanac[c.id]?.discovered&&
    (state.seeds[c.id]||state.plots.some(p=>p.cropId===c.id)));
  const done=club.last===state.day;
  const short=state.coins<fee;
  return <section className="seed-club">
    <div className="flex flex-wrap gap-2 items-center justify-between">
      <strong className="inline-flex gap-2 items-center"><Sprout size={19}/>เรือนเพาะของนักขาย</strong>
      <span>ยอดสะสม {club.sold} ชิ้น</span>
    </div>
    <p>ขายผักทุก {batch} ชิ้น ใช้สิทธิ์ฝากเพาะลูกผสมที่ยังขาดได้ 1 ซอง วันละ 1 ครั้ง ยอดสะสมข้ามวันได้</p>
    <progress aria-label="ยอดขายสะสมสำหรับฝากเพาะ" max={batch} value={Math.min(batch,club.sold)}/>
    {crop&&!done&&<div className="flex flex-wrap gap-2 justify-between items-center">
      <div><b>{crop.nameTh}</b> · โต {crop.growDays} วัน
        <p>{short?'ขาดอีก '+money(fee-state.coins):'ซื้อแล้วเหลือ '+money(state.coins-fee)} เหรียญ</p>
      </div>
      <button disabled={short||club.sold<batch} onClick={()=>claim(crop.id,'nursery',date)}>
        ฝากเพาะ · {money(fee)} เหรียญ
      </button>
    </div>}
    {crop&&!done&&state.unlockedZones===4&&club.sold<batch&&<details className="mt-2">
      <summary className="cursor-pointer py-2 font-semibold">ทางเลือกสำหรับสวนใหญ่ · ใช้ยอด {expressBatch} ชิ้น</summary>
      <p>รับเมล็ดเดียวกัน ใช้สิทธิ์วันนี้ร่วมกัน หรือขายอีก {batch-club.sold} ชิ้นเพื่อใช้ราคาปกติ</p>
      <button className="my-1" disabled={state.coins<expressFee||club.sold<expressBatch} onClick={()=>claim(crop.id,'express',date)}>
        ใช้ {expressBatch} ชิ้น + {money(expressFee)} เหรียญ
      </button>
      <p>{state.coins<expressFee?'ขาดอีก '+money(expressFee-state.coins):'ซื้อแล้วเหลือ '+money(state.coins-expressFee)} เหรียญ</p>
    </details>}
    <div role="status">
      {done&&<b>รับเมล็ดวันนี้แล้ว · ฝากเพาะได้อีกวันพรุ่งนี้</b>}
      {pending.length>0&&<p>ปลูกและเก็บเกี่ยวเพื่อลงสมุด · {pending.map(c=>c.nameTh).join('、')}</p>}
      {!crop&&!pending.length&&<p>สะสมลูกผสมครบแล้ว</p>}
    </div>
  </section>
}

function Motif({id}:{id:string}){
  return <svg viewBox="0 0 40 40" aria-hidden="true">
    {id==='petals'?<g transform="rotate(28 20 20)">
      <path fill="#ff88aa" d="M20 36Q-2 18 13 5L20 10L25 4Q40 15 20 36"/>
      <path fill="#ffe1e7" d="M20 35Q14 17 25 5Q39 16 20 35"/>
    </g>:id==='wings'?<>
      <g fill="#78eeff" stroke="#4963a8" strokeWidth="2">
        <path d="M20 21Q1 -6 3 15Q4 22 10 22Q2 36 15 33L20 25Z"/>
        <path d="M20 21Q39 -6 37 15Q36 22 30 22Q38 36 25 33L20 25Z"/>
      </g><path d="M20 15V29" stroke="#473269" strokeWidth="3"/>
    </>:id==='lanterns'?<>
      <path d="M20 32v6M13 6h14M13 32h14" stroke="#9a452b" strokeWidth="3"/>
      <rect x="7" y="7" width="26" height="24" rx="9" fill="#ff8845"/>
      <ellipse cx="20" cy="19" rx="8" ry="12" fill="#ffef9b"/>
      <path d="M8 13h24M8 25h24" stroke="#ffa355" strokeWidth="2"/>
    </>:<>
      <path d="M20 0L25 15L40 20L25 25L20 40L15 25L0 20L15 15Z" fill="#dec2ff"/>
      <path d="M20 6L23 17L34 20L23 23L20 34L17 23L6 20L17 17Z" fill="#fffce3"/>
    </>}
  </svg>
}
export function GardenLights({id,preview=false}:{id:string;preview?:boolean}){
  const theme=themes.find(t=>t.id===id);
  if(!theme)return null;
  return <div aria-hidden="true" className={'garden-lights '+id+(preview?' sample':'')}>
    {Array.from({length:preview?7:16},(_,i)=>
      <i key={id+i} style={{left:(preview?8+i*14:3+(i*37)%94)+'%',top:(i*47%96)+'%',
        width:(preview?20+i%3*5:12+i%5*4),color:theme.color,
        animationDelay:-(i*3.7+2)+'s',animationDuration:(preview?4:11)+i%5+'s'}}>
        <Motif id={id}/>
      </i>)}
  </div>
}

export function Festival({state,claim}:Props){
  const {club,date}=state.rewards;
  const [pick,select]=useState(club.active||themes[0].id);
  const t=themes.find(x=>x.id===pick)!;
  const owned=club.owned.includes(t.id);
  const active=club.active===t.id;
  const diff=state.coins-t.price;
  return <section className="festival">
    <h3>เทศกาลในสวน · {club.owned.length}/{themes.length}</h3>
    <p>ซื้อถาวรเมื่อเปิดครบ 24 แปลง · สลับหรือปิดได้ฟรี ไม่มีผลต่อรายได้</p>
    <div className="festival-view"><GardenLights id={pick} preview/></div>
    <div className="row">{themes.map(x=><button key={x.id} aria-pressed={pick===x.id} onClick={()=>select(x.id)}>
      <Motif id={x.id}/>{x.name}{club.owned.includes(x.id)?' ✓':''}</button>)}</div>
    <div className="row" role="status">
      {owned?<button onClick={()=>claim(active?'':pick,'equip',date)}>{active?'ปิดเอฟเฟกต์':'ใช้ในสวน'}</button>:<>
        <button disabled={state.unlockedZones<4||diff<0} onClick={()=>claim(pick,'festival',date)}>ซื้อและใช้ · {money(t.price)} เหรียญ</button>
        <span>{diff<0?'ขาดอีก ':'ซื้อแล้วเหลือ '}{money(Math.abs(diff))} เหรียญ</span>
      </>}
    </div>
  </section>
}
