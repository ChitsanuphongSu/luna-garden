import {Token} from './ModelView';
import {Festival} from './GardenClub';
import {useState} from 'react';
import {Gift,RotateCw,Undo2,X} from 'lucide-react';
import {DECORATIONS,PETS} from '../game/data';
import type {GameState} from '../game/types';
import {cost,gifts,giftText,skills,unlocked,type Claim} from '../game/rewards';
import {collections} from '../game/furnishings';
import {residents} from '../game/residents';
import {decorById,invalid,key,plot,position,squares,type Placement} from '../game/layout';
import {DecorSprite,PetSprite} from './StorybookArt';
import {ModalShell} from './ModalShell';
import './gardenGifts.css';

type Props={state:GameState;close:()=>void};
export function Rewards({state,close,claim,shop}:{claim:Claim;shop:()=>void}&Props){
 const r=state.rewards;
 const days=r.visits%7|| (r.claimed.includes('visit')?7:0);
 return <ModalShell panelClassName="rounded-3xl" onClose={close} ariaLabel="ของขวัญประจำวัน">
  <div className="keepsakes">
   <header><Gift/><h2>จดหมายจากโมจิ</h2><button aria-label="ปิดของขวัญ" onClick={close}><X/></button></header>
   <section className="postcard">
    <PetSprite petId="mochi" size={68}/>
    <div><b>สะสมวันมาเยือน · แสตมป์ {r.stamps} ดวง</b>
    <p>รับได้ทุกวันหลังเที่ยงคืนเวลาไทย หยุดเล่นแล้วกลับมานับต่อได้จ้ะ</p></div>
   </section>
   <article>
     <div><b>ยินดีต้อนรับกลับ · ทำสวนต่อเนื่อง {r.streak} วัน</b>
       <p>เก็บเกี่ยวหรือส่งออเดอร์ แล้วเข้าสวนต่อหรือตื่นเช้าวันถัดไป รับ 1 แสตมป์ต่อวันในเกม ทุก ๆ 3 วันติดกัน รับ 2 ดวงแทน 1 ดวง</p>
       {r.lastReturnDay>0&&<small>รับล่าสุดสำหรับวันที่ {r.lastReturnDay} ในสวน · เว้นวันเริ่มนับใหม่ แสตมป์เดิมยังอยู่</small>}
     </div>
   </article>
   <div className="week">{['🪙','🌱','🪴','🪙','💌','🪴','🎁'].map((icon,i)=>
     <span key={i} data-earned={i<days}>{i<days?'✓':<Token icon={icon}/>}<small>วัน {i+1}</small></span>)}</div>
   <small>ครบวันที่ 7 รับ 60 เหรียญและ 5 แสตมป์ แล้วเริ่มรอบใหม่</small>
   {gifts(state).map(g=><article key={g.id}>
     <div><b>{g.name}</b><p>{giftText(g.gift)}</p></div>
     <button data-gift={g.id} disabled={!g.ready||r.claimed.includes(g.id)} onClick={()=>claim(g.id,'claim',r.date)}>
      {r.claimed.includes(g.id)?'รับแล้ว':g.ready?'รับของขวัญ':'รอทำกิจกรรม'}</button>
   </article>)}
   <button className="w-full" onClick={shop}>แลกแสตมป์หรือดูของจากชาวบ้าน</button>
   <h3>เพื่อนช่วยสวน · ลูบได้วันละครั้งต่อตัวในเกม</h3>
   {PETS.map(p=>{
     const pet=state.pets[p.id];
     return <article key={p.id}>
       <PetSprite petId={p.id} size={48}/>
       <div className="flex-1"><b>{p.nameTh} · ♥ {pet.affection}</b>
         <p>{skills[p.id]} {pet.affection>=9?2:1} แปลงเมื่อลูบ</p>
         {p.id==='pangpond'&&<p>ถ้าไม่มีดินให้พรวน จะหาเมล็ดพื้นฐานที่ยังไม่มีในถุงหรือแปลง {pet.affection>=9?2:1} ซอง เน้นพ่อแม่พันธุ์และออเดอร์</p>}
         <small>{pet.owned?pet.pettedToday?'ลูบแล้ววันนี้':'แตะตัวน้องในสวนได้เลย':'รับเลี้ยงได้ที่ร้านลูน่า'}</small></div>
     </article>
   })}
   <small>เมื่อได้รับหัวใจดวงที่ 10 จะช่วยได้ครั้งละ 2 แปลงถ้ามีงานให้ทำ โบนัสเดิมยังได้รับแม้ไม่มีแปลงที่ต้องช่วย</small>
  </div>
 </ModalShell>
}
function requirement(id:string){
 if(id==='rose_arch')return 'ส่งงานช่อวันเกิดให้โรส หรือค้นพบหัวไชเท้ากุหลาบ';
 if(id==='basket')return 'คืนตะกร้าให้สายธาร';
 if(id==='ribbon')return 'ให้เมย์ใช้สตรอว์เบอร์รี 1 ผลย้อมผ้า';
 if(id.startsWith('friend_'))return 'สนิทกับ'+residents[id.slice(7) as keyof typeof residents][0]+' ครบ 5 หัวใจ';
 return '';
}
export function DecorShop({state,claim,edit}:{state:GameState;claim:Claim;edit:()=>void}){
 const [group,setGroup]=useState(1);
 const [picked,setPicked]=useState('');
 const list=DECORATIONS.filter(d=>(d.collection??0)===group);
 const d=list.find(o=>o.id===picked)??list[0];
 const owned=!!d&&state.ownedDecors.includes(d.id),allowed=!!d&&unlocked(state,d.id);
 return <div className="keepsakes catalog">
   <nav>{collections.map((label,i)=><button key={label} aria-pressed={group===i} onClick={()=>setGroup(i)}>{label}</button>)}<button aria-pressed={group===-1} onClick={()=>setGroup(-1)}>เทศกาลในสวน</button></nav>
   {group===-1?<Festival state={state} claim={claim}/>:<>
   <section className="postcard">
     <DecorSprite decorId={d.id} size={83}/>
     <div><b>{d.nameTh} · มี {Number(owned)} ชิ้น</b>
     <p>{d.buffTh} · {d.width??1} × 1 ช่อง</p>
     {!owned&&<p>{requirement(d.id)}</p>}
     {!owned&&d.price>0&&<p>{state.coins>=d.price?'ซื้อแล้วเหลือ '+(state.coins-d.price):'ขาดอีก '+(d.price-state.coins)} เหรียญ</p>}
     <div className="row">
     {owned?<button onClick={edit}>จัดสวน</button>:<>
       <button disabled={!allowed||state.coins<d.price} onClick={()=>claim(d.id,'buy',state.rewards.date)}>
       {d.price?'ซื้อ '+d.price+' เหรียญ':d.id==='ribbon'?'ส่งผลไม้แลกริบบิ้น':'รับของที่ระลึก'}</button>
       {group>0&&d.price>0&&<button disabled={state.rewards.stamps<cost(d.id)} onClick={()=>claim(d.id,'stamp',state.rewards.date)}>แลก {cost(d.id)} แสตมป์</button>}
     </>}
     </div></div>
   </section>
   <p role="status">มี {state.rewards.stamps} แสตมป์ · เลือกดูตัวอย่างก่อนซื้อ ของที่ซื้อจะเข้าคลัง</p>
   <div className="shelf">{list.map(o=><button key={o.id} data-preview={o.id} aria-pressed={d.id===o.id} onClick={()=>setPicked(o.id)}>
     <DecorSprite decorId={o.id} size={56}/><span>{o.nameTh}</span>
     <small>{state.placedDecors.includes(o.id)?'วางแล้ว':state.ownedDecors.includes(o.id)?'ในคลัง':o.price?o.price+' เหรียญ':'ของขวัญ'}</small>
   </button>)}</div>
   </>}
 </div>
}
export function Layout({state,close,save,shop}:Props&{save:(items:Placement[])=>void;shop:()=>void}){
 const [list,set]=useState(state.placements);
 const [undo,remember]=useState<Placement[][]>([]);
 const [selected,select]=useState(state.ownedDecors.find(id=>!state.placedDecors.includes(id))??state.ownedDecors[0]);
 const initial=state.placements.find(p=>p.decorId===selected);
 const [cursor,move]=useState<[number,number]>(initial?[initial.gridX,initial.gridZ]:[2,7]);
 const [rotation,rotate]=useState(initial?.rotation??0);
 const [x,z]=cursor;
 const old=list.find(p=>p.decorId===selected);
 const ghost=position(selected,x,z,rotation);
 const rest=list.filter(p=>p!==old);
 const next=[...rest,ghost];
 const error=selected?invalid(next,state.ownedDecors):'ยังไม่มีของในคลัง';
 const def=decorById.get(selected);
 function pick(id:string){
   select(id);
   const p=list.find(o=>o.decorId===id);
   rotate(p?.rotation??0);
   if(p)move([p.gridX,p.gridZ]);
 }
 function change(items:Placement[]){remember([...undo,list]);set(items)}
 return <ModalShell panelClassName="rounded-3xl" onClose={close} ariaLabel="จัดสวน" maxWidthClass="max-w-4xl" closeOnBackdrop={false}>
  <div className="keepsakes" onKeyDown={e=>{
    const delta:Record<string,number[]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]};
    if(delta[e.key]){
      e.preventDefault();const [dx,dz]=delta[e.key];
      move([Math.min(9,Math.max(0,x+dx)),Math.min(7,Math.max(0,z+dz))]);
    }
  }}>
    <header><h2>จัดสวน · {list.length} ชิ้น</h2><button onClick={close}>ยกเลิก</button>
      <button onClick={()=>save(list)}>บันทึกผัง</button></header>
    {state.layoutNotice&&<p>{state.layoutNotice}</p>}
    <div className="arrange">
      <section><div className="garden-grid">
       {Array.from({length:80},(_,i)=>{
         const a=i%10,b=Math.floor(i/10),placed=list.find(p=>squares(p).includes(i));
         const preview=selected&&squares(ghost).includes(i);
         const item=preview?ghost:placed;
         return <button key={i} data-cell={i} aria-label={'ช่อง '+(a+1)+','+(b+1)}
           data-type={preview?error?'bad':'ok':plot(a,b)?'plot':b<2||i===41?'protected':'free'}
           onClick={()=>{if(placed&&!preview)pick(placed.decorId);else move([a,b])}}>
          {item?<span style={{transform:'rotate('+item.rotation+'deg)',opacity:preview?.82:1,width:'100%'}}>
             {key(item.gridX,item.gridZ)===i?<DecorSprite decorId={item.decorId} size={38}/>: '•'}</span>:
            i===3?<Token icon="🏡"/>:i===13?'↑':i===41?'👣':plot(a,b)?<Token icon="🌱"/>:''}
         </button>
       })}
      </div><p>เลือกของ แล้วแตะช่องหญ้าหรือใช้ปุ่มลูกศรเลื่อนเงา · เว้นทางเดินรอบแปลง</p></section>
      <section>
        <div className="row"><b>คลัง {state.ownedDecors.length} ชิ้น</b>
        <button disabled={undo.length>0} onClick={shop}>ร้านของแต่ง</button></div>
        <div className="inventory">{state.ownedDecors.map(id=><button key={id} aria-pressed={selected===id} onClick={()=>pick(id)}>
          <DecorSprite decorId={id} size={36}/>{decorById.get(id)?.nameTh}{list.some(o=>o.decorId===id)?' ✓':''}</button>)}</div>
        {def&&<p>{def.nameTh} · {rotation}°</p>}
        {def&&!def.collection&&<small>{old?'เก็บแล้วจะเสียโบนัส · ':''}{def.buffTh}</small>}
        <p role="status" className={error?'text-red-800':'text-green-800'}>{error?'✕ '+error:'✓ วางได้'}</p>
        <div className="row">
          <button disabled={!selected} onClick={()=>rotate((rotation+90)%360)}><RotateCw size={16}/> หมุน</button>
          <button disabled={!!error} onClick={()=>change(next)}>วางตรงนี้</button>
          <button disabled={!old} onClick={()=>change(rest)}>เก็บ</button>
          <button disabled={!undo.length} onClick={()=>{set(undo.at(-1)!);remember(undo.slice(0,-1))}}><Undo2 size={16}/> ย้อน</button>
        </div>
        <small>กดวางตรงนี้ก่อนบันทึกผัง · ยกเลิกเพื่อทิ้งการแก้ไขทั้งหมด</small>
      </section>
    </div>
  </div>
 </ModalShell>
}

export function DecorGallery(){
 return <main className="keepsakes catalog mx-auto max-w-6xl p-4">
  <h2>ของตกแต่งสวนผักลูน่า · {DECORATIONS.length} ชิ้น</h2>
  {collections.map((label,i)=><section key={label}>
    <h3>{label}</h3>
    <div className="grid grid-cols-3 sm:grid-cols-8 gap-2">
      {DECORATIONS.filter(d=>(d.collection??0)===i).map(d=><div key={d.id} data-art={d.id} className="grid justify-items-center rounded-2xl bg-white py-2 text-center">
       <DecorSprite decorId={d.id} size={68}/><small>{d.nameTh}</small>
      </div>)}
    </div>
  </section>)}
 </main>
}
