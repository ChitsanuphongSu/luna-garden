import {residents} from '../game/residents';
import {customers,fans} from '../game/business';
import {useState} from 'react';
import {CookingPot,Sprout,Store,Users,X,Coins} from 'lucide-react';
import type {GameState,ToolId} from '../game/types';
import {CROPS,CROP_MAP} from '../game/data';
import {getEffectiveGrowDays} from '../game/engine';
import {recipes,recipeIds,quote,stock,queue,raw,price,margin,rates,ingredients,available,
  millOpen,cornDue,LIMIT,LAND,HIVE,ROD,type BusinessAction,type Recipe} from '../game/business';
import {ModalShell} from './ModalShell';
import {CropIllustration} from './StorybookArt';
import './creek.css';

type Props={initial?:Recipe;watch?:()=>void;kitchen?:boolean;state:GameState;close:()=>void;act:(a:BusinessAction)=>void;tile:(i:number)=>void;
  tool:(t:ToolId)=>void;seed:(id:string)=>void;message?:string};
const tabs=[['สวน',Sprout],['ครัว',CookingPot],['แผงขาย',Store],['ชุมชน',Users]] as const;
const tools=[['HOE','พรวน'],['SEED','ปลูก'],['WATER','รดน้ำ'],['HARVEST','เก็บ'],['FERTILIZER','ใส่ปุ๋ย']] as const;
function Art({id}:{id:Recipe|'bridge'|'stall'}){
  const n=id==='bridge'?7:id==='stall'?8:recipeIds.indexOf(id);
  return <i className="creek-art" aria-hidden style={{backgroundPosition:(n%3)*50+'% '+Math.floor(n/3)*50+'%'}}/>;
}
export function Creek(p:Props){
  const {state:s,act}=p,b=s.business;
  const [tab,select]=useState(s.activeModal==='STALL'?2:s.activeModal==='COMMUNITY'?3:p.kitchen?1:0);
  const [confirm,ask]=useState(false);
  const owned=b.plots.length>0;
  const waiting=queue(b);
  return <ModalShell ariaLabel="สวนริมห้วย" onClose={p.close} panelClassName="creek" maxWidthClass="max-w-3xl">
    <header><Sprout/><strong>สวนริมห้วย</strong><Coins size={18}/>{s.coins.toLocaleString()}<button aria-label="ปิดสวนริมห้วย" onClick={p.close}><X size={20}/></button></header>
    {!owned?<section className="creek-buy">
      <Art id="bridge"/><h2>ข้ามสะพานไปปลูกอีก 9 แปลง</h2>
      <p>สวน 3 × 3 พร้อมโรงครัว เตาอบ โต๊ะแปรรูป และแผงขาย</p>
      <p>ใช้เมล็ด เครื่องมือ และพลังงานร่วมกับสวนหลัก</p>
      {s.unlockedZones!==4?<b>เปิดสวนหลักให้ครบ 24 แปลงก่อน · ราคา {LAND} เหรียญ</b>:
        <><p>สิทธิ์ถาวร {LAND} เหรียญ · {s.coins<LAND?'ขาดอีก '+(LAND-s.coins):'ซื้อแล้วเหลือ '+(s.coins-LAND)} เหรียญ</p>
        <button className="go" disabled={s.coins<LAND} onClick={()=>confirm?act('land'):ask(true)}>{confirm?'ยืนยันซื้อ '+LAND+' เหรียญ':'ขยายสวน'}</button>
        {confirm&&<button onClick={()=>ask(false)}>ยกเลิก</button>}</>}
    </section>:<>
    <nav>{tabs.map(([label,Icon],i)=><button key={label} aria-pressed={tab===i} onClick={()=>select(i)}><Icon size={18}/>{label}</button>)}</nav>
    <section key={tab}>
      {tab===0?<Field {...p}/>:tab===1?<Kitchen {...p}/>:tab===2?<Stall {...p}/>:<Community {...p}/>}
      <div className="creek-queue" aria-live="polite"><b>คิวผลิต {waiting.length}/{LIMIT}</b>
        {waiting.length===0&&<button onClick={()=>select(1)}>เลือกสูตรที่ครัว</button>}
        {waiting.map(l=><button key={l.jobId} disabled={l.status!=='ready'} onClick={()=>act({claim:l.jobId})}>
          <Art id={l.recipeId}/>{l.status==='ready'?'รับ'+recipes[l.recipeId].name:'พร้อมวันที่ '+l.readyDay}</button>)}
        <button onClick={()=>select(2)}>คลัง {b.lots.filter(l=>l.status==='stock').length}</button>
      </div>
    </section></>}
  </ModalShell>
}

function Field({state:s,tool,seed,tile,message}:Props){
  return <div className="creek-split">
    <div className="creek-field">{s.business.plots.map(p=>{
      const c=p.cropId?CROP_MAP[p.cropId]:null;
      const left=c?getEffectiveGrowDays(p,c)-p.growthDays:0;
      const label=c?(left?'อีก '+left+' วัน':'เก็บได้'):(p.tilled?'พร้อมปลูก':'ดินว่าง');
      return <button key={p.index} data-wet={p.watered} data-tilled={p.tilled}
        aria-label={'ริมห้วยแปลง '+(p.index+1)+' '+(c?.nameTh??'')+' '+label+(p.watered?' รดแล้ว':'')}
        onClick={()=>tile(p.index)} title={c?.nameTh}>
        {c&&<CropIllustration cropId={c.id} size={35}/>}
        <span>{p.fertilized?'✦ ':''}{p.quality==='golden'?'★ ':''}{label}</span>
      </button>
    })}</div>
    <article><h2>สวนฝั่งห้วย · วันที่ {s.day}</h2>
      <p>พลังงาน {s.energy}/{s.maxEnergy} · ปุ๋ย {s.fertilizerCount} ถุง</p>
      <div className="creek-tools">{tools.map(([id,name])=><button key={id} aria-pressed={s.activeTool===id} onClick={()=>tool(id)}>{name}</button>)}</div>
      <select aria-label="เมล็ดริมห้วย" value={s.selectedSeedId} onChange={e=>{seed(e.target.value);tool('SEED')}}>
        {CROPS.filter(c=>s.seeds[c.id]>0||c.id===s.selectedSeedId).map(c=><option key={c.id} value={c.id}>{c.nameTh} × {s.seeds[c.id]??0}</option>)}
      </select>
      <p role="status">{message||'เลือกเครื่องมือแล้วแตะแปลง ดินสีเข้มคือรดน้ำแล้ว'}</p>
      <small>เก็บผักเข้ายุ้งฉาง แล้วเลือกสูตรที่ครัว</small>
    </article>
  </div>
}

function Kitchen({state:s,act,initial}:Props){
  const [id,pick]=useState<Recipe>(initial??'soup'),[gold,setGold]=useState(false);
  const r=recipes[id],{lot,reason}=quote(s,id,gold);
  return <div className="creek-split kitchen">
    <aside>{recipeIds.map(k=><button key={k} aria-pressed={k===id} onClick={()=>{pick(k);setGold(false)}}><Art id={k}/>{recipes[k].name}</button>)}</aside>
    <article>
      <div className="creek-hero"><Art id={id}/><div><small>{r.station} · ได้ 1 ชิ้น</small><h2>{r.name}</h2>
        <p>รับเช้าวันที่ {lot.readyDay}</p></div></div>
      <small>♥ ของโปรดของ{fans(id).map(n=>residents[n][0]).join(' · ')}</small>
      {r.crops.length>0?<>
        <div className="creek-items">{[...new Set<string>(r.crops)].map(c=><span key={c}><CropIllustration cropId={c} size={26}/>
        {CROP_MAP[c].nameTh} × {r.crops.filter(x=>x===c).length} (มี {s.harvested[c]?.[gold?'golden':'normal']??0})</span>)}</div>
        <label><input type="checkbox" checked={gold} onChange={e=>setGold(e.target.checked)}/> ใช้เกรดทองทั้งสูตร ★</label>
      </>:<p>{id==='bread'?'แป้งข้าวโพด 1 + น้ำผึ้ง 1 จากคลัง':'เก็บน้ำหวานจากรังได้วันละ 1 ขวด'}</p>}
      {id==='bread'&&lot.parents.length===2&&<small>ใช้แป้ง #{lot.parents[0]} และน้ำผึ้ง #{lot.parents[1]} · {ingredients(lot)}</small>}
      <p>{(id!=='bread'||lot.parents.length===2)&&<>ขายสด {raw(lot)} · </>}ค่าผลิตครั้งนี้ {r.fee} เหรียญ</p>
            {(id!=='bread'||lot.parents.length===2)&&<p>ราคากลาง {price(lot)} · ได้เพิ่ม {margin(lot)} หลังหักค่าผลิตรวม {lot.fee}</p>}
      <button disabled={!!reason} className="go" onClick={()=>{act({cook:id,gold,jobId:lot.jobId});setGold(false)}}>
        {reason||('สั่งผลิต'+(gold?' ★ ทอง':'')+' · '+r.fee+' เหรียญ')}</button>
    </article>
  </div>
}

function Stall({state:s,act,watch}:Props){
  const buyers=customers(s.business,s.day);
  const b=s.business,listed=b.lots.filter(l=>l.status==='listed');
  const [selected,pick]=useState<Recipe>(),[qty,count]=useState(1),[rate,setRate]=useState(100);
  const ids=recipeIds.filter(k=>stock(b,k).length);
  const id=selected&&ids.includes(selected)?selected:ids[0];
  const lots=stock(b,id),max=Math.min(lots.length,LIMIT-listed.length),n=Math.min(qty,max);
  const batch=lots.slice(0,n);
  return <>
    <div className="creek-split">
      <aside><b>คลังสินค้า · ขายชิ้นเก่าก่อน</b>
      {ids.map(k=><button key={k} aria-pressed={id===k} onClick={()=>{pick(k);count(1)}}><Art id={k}/>{recipes[k].name} × {stock(b,k).length}</button>)}
      {!ids.length&&<><Art id="stall"/><p>รับสินค้าจากคิวผลิตเพื่อวางขาย</p></>}</aside>
      <article><h2>แผงขายทิศใต้ · {listed.length}/{LIMIT}</h2>
      <p>♥ ขายของโปรดสำเร็จ ได้ความสัมพันธ์ +1 ต่อคนต่อวัน สูงสุด 100</p>
      <p>ปิดยอดเมื่อนอน ขายของราคาต่ำก่อน ของเหลือคืนคลัง</p>
      <small>90% ขายได้ 3 ชิ้น · 100% ขายได้ 2 · 120% ขายได้ 1 นับรวมชิ้นที่ถูกกว่าด้วย</small>
      {n>0&&<>
        <div className="creek-tools">{rates.map(v=><button key={v} aria-pressed={rate===v} onClick={()=>setRate(v)}>{v}%</button>)}
          <select aria-label="จำนวนวางขาย" value={n} onChange={e=>count(Number(e.target.value))}>
            {Array.from({length:max},(_,i)=><option key={i} value={i+1}>{i+1} ชิ้น</option>)}
          </select></div>
        {batch.map(l=><p key={l.jobId}>#{l.jobId} · {ingredients(l)} · ขาย {price(l,rate)} · ส่วนต่าง {margin(l,rate)}</p>)}
        <button className="go" onClick={()=>{act({list:id,qty:n,rate,first:lots[0].jobId});count(1)}}>วางขาย {n} ชิ้น · {batch.reduce((sum,l)=>sum+price(l,rate),0)} เหรียญ</button>
      </>}
      {watch&&listed.length>0&&<button className="go" onClick={watch}>ไปดูลูกค้าที่แผงขาย</button>}
      {listed.slice().sort((a,b)=>a.rate-b.rate).map((l,i)=><button key={l.jobId} onClick={()=>act({remove:l.jobId})}><Art id={l.recipeId}/>{recipes[l.recipeId].name} · {price(l)} · {buyers[i]?'จองโดย'+residents[buyers[i].npc][0]+(buyers[i].favorite?' ♥':''):'รอคืน'} × ถอน</button>)}
      </article>
    </div>
    {b.history.length>0&&<details><summary>บัญชีแผงขาย · ล่าสุด {b.history.length} ชิ้น</summary>{b.history.map((x,i)=><p key={i}>{x}</p>)}</details>}
  </>
}

function Community({state:s,act}:Props){
  const b=s.business,n=cornDue(s);
  return <div className="creek-people">
    <article><h2>วิน · โรงสี</h2><p>{n?'ส่งข้าวโพดปกติ '+n+' ฝัก · มี '+available(s,'corn'):'โรงสีพร้อมใช้งาน'}</p>
      {n>0&&<small>นับรวมงานซ่อมเดิม แครอทที่ส่งแล้ว 1 หัวแทนข้าวโพด 2 ฝัก</small>}
      <button disabled={millOpen(s)||available(s,'corn')<n} onClick={()=>act('mill')}>{millOpen(s)?'ซ่อมแล้ว · ทำแป้งที่ครัว':'ส่งข้าวโพด รับ 100 เหรียญ'}</button></article>
    <article><h2>ลุงรวง · รังผึ้ง</h2><p>ตั้งรังถาวรแล้วผลิตน้ำผึ้งวันละขวด</p>
      <button disabled={b.hive||s.coins<HIVE} onClick={()=>act('hive')}>{b.hive?'ตั้งรังแล้ว':'ตั้งรัง · '+HIVE+' เหรียญ'}</button></article>
    <article><h2>ยายม่วง · เตาอบ</h2><p>มีแป้งในคลังเพื่อรับสูตร ใช้แป้งและน้ำผึ้งอบขนมปัง</p>
      <button disabled={b.bread||!stock(b,'flour').length} onClick={()=>act('bread')}>{b.bread?'รับสูตรแล้ว':'รับสูตรขนมปัง'}</button></article>
    <article><h2>สายธาร · ท่าน้ำ</h2><p>ขายสินค้าสำเร็จก่อน ซื้อเบ็ดเพื่อตกปลาอบกระเทียมวันละครั้ง</p>
      <button disabled={b.rod||!b.history.length||s.coins<ROD} onClick={()=>act('rod')}>{b.rod?'มีเบ็ดแล้ว · ทำปลาที่ครัว':'ซื้อเบ็ด · '+ROD+' เหรียญ'}</button></article>
  </div>
}
