import {useState} from 'react';
import {Store,Moon,Flower2,Caravan,Croissant,Sprout,Soup,Telescope} from 'lucide-react';
import {canDeliver,nextVisit,offers,visiting,type Trade} from '../game/market';
import {CROP_MAP,HYBRID_CROPS,WEATHER_INFO} from '../game/data';
import type {GameState} from '../game/types';
import {CropIllustration} from './StorybookArt';
import './market.css';

const signs={bread:Croissant,flowers:Flower2,night:Moon,travel:Caravan,ton:Sprout,muang:Soup,moon:Moon};
function dailyHint(state:GameState){
  const hidden=HYBRID_CROPS.filter(c=>!state.almanac[c.id]?.discovered);
  return hidden.length?hidden[(state.day-1)%hidden.length].riddle:'ค้นพบพันธุ์ผสมครบแล้ว';
}
export function Market({state,trade,night}:{state:GameState;trade:Trade;night:boolean}){
 const [receipt,setReceipt]=useState('');
 const [section,show]=useState('all');
 const local:Record<string,string>={win:'bread',rose:'flowers',ton:'ton',muang:'muang'};
 const featured=local[state.locationId];
 const forecast=<aside><Telescope size={24}/><div><b>ข่าวจากหอดูดาว · พรุ่งนี้{WEATHER_INFO[state.tomorrowWeather].nameTh}</b>
    <p>{dailyHint(state)}</p></div></aside>;
 const all=offers(state).sort((a,b)=>Number(b.key===featured)-Number(a.key===featured));


 return <section className="bazaar" data-night={night}>
   <header><Store size={32}/><div><h3>ตลาดชุมชน · วันที่ {state.day}</h3>
    <p>{visiting(state.day)?'พ่อค้ามาถึงแล้ว · ':''}พ่อค้าแวะวันที่ 3 และ 6 ของฤดู · กลับมาวันที่ {nextVisit(state.day)}</p></div></header>
   <div aria-label="ปฏิทินพ่อค้าเดินทาง" className="my-3 grid grid-cols-7 gap-1">
     {Array.from({length:7},(_,i)=>state.day+i).map(d=>
       <div key={d} className={'rounded-xl text-center py-2 text-xs leading-relaxed '+(visiting(d)?'bg-emerald-800 text-white':'bg-amber-100 text-amber-950')}>
         {d===state.day?'วันนี้':d}<br/>{visiting(d)?'มา':'·'}
       </div>)}
   </div>
   {state.locationId==='library'&&forecast}
   <nav>{[['all','ทุกแผง'],['open','ซื้อได้เลย'],['night','ยามค่ำ'],['local','ร้านอาชีพ']].map(([id,label])=>
    <button key={id} aria-pressed={section===id} onClick={()=>show(id)}>{label}</button>)}</nav>
   <p>ตลาดกลางคืนเปิดเมื่อพลังเหลือไม่เกิน 16% · ขนมปังซื้อได้ก่อนค่ำเมื่อพลังยังไม่เต็ม</p>
   <p role="status">{receipt||'ของเติมทุกเช้า · เมล็ดในชุดอย่างละ 1 ต่อรูป · ขนมปังกินทันที'}</p>
   {section==='night'&&!state.market.featured&&<p>ค้นพบพันธุ์ผสมแล้ว แผงนักสะสมจะเริ่มขายเมล็ดพิเศษในคืนถัดไป</p>}
   <div className="stalls">
   {all.filter(o=>section==='all'||(section==='open'&&!o.lock&&o.left&&o.price<=state.coins)||
      (section==='night'&&['night','moon'].includes(o.key))||(section==='local'&&['ton','muang'].includes(o.key))).map(o=>{
     const Icon=signs[o.key as keyof typeof signs];
     const closed=!!o.lock||!o.left||o.price>state.coins;
     return <article key={o.key} data-stall={o.key}>
       <h4><Icon size={20}/>{o.title}{featured===o.key?' ★':''}<small>เหลือ {o.left}</small></h4>
       <div className="goods">
          {o.energy>0&&<Croissant color="#ab6325" fill="#ffcb6b" size={40}/>}
          {o.ids.map((id,i)=><CropIllustration key={i} cropId={id} size={42}/>)}
          {o.fertilizer>0&&<span>ปุ๋ย ×{o.fertilizer}</span>}
       </div>
       <b>{o.description}{o.energy>0?' · ฟื้นสูงสุด '+o.energy+' พลัง':''}</b>
       <p>{o.ids.map(id=>CROP_MAP[id].nameTh).join(' · ')}</p>
       <footer><span>{!o.left?'หมดวันนี้':o.lock||(o.price>state.coins?'เงินไม่พอ':'ซื้อแล้วเหลือ '+(state.coins-o.price))}</span>
         <button disabled={closed} onClick={()=>{
           trade(o.key,state.day);
           setReceipt('ซื้อ'+o.description+' แล้ว · จ่าย '+o.price+' เหรียญ');
         }}>{o.price} เหรียญ</button></footer>
       {o.key==='muang'&&o.lock&&<button disabled={!canDeliver(state)} onClick={()=>{
         trade('deliver',state.day);setReceipt('ส่งผักให้ยายม่วงแล้ว · เปิดชุดสวนครัวถาวร');
       }}>ส่งผักให้ยายม่วง</button>}
     </article>
   })}
   </div>
   {state.locationId!=='library'&&forecast}
 </section>
}
