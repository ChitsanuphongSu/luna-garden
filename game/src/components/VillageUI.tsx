import {recall} from '../game/friendStories';
import {gathering} from '../game/village';
import {today} from '../game/stories';
import {tastes,recipes} from '../game/business';
import {JobBoard} from './JobBoard';
import {current,jobIds,jobs,type JobHandler} from '../game/lessons';
import {PaperDoll} from './Wardrobe';
import {useEffect,useState} from 'react';
import {Map,BookHeart,Sun,Moon,Home,X} from 'lucide-react';
import {ModalShell} from './ModalShell';
import {CROPS,CROP_MAP} from '../game/data';
import {residents} from '../game/residents';
import {benefits,levels,hearts,ranks,doors,places,ids,schedule,favorites,type Door,type Gift,type Villager} from '../game/village';
import type {GameState} from '../game/types';
import type {Stop} from '../world/Town';
import dayMap from '../../../docs/Art Direction/village-02-day.png';
import nightMap from '../../../docs/Art Direction/village-02-night.png';
import './village.css';

export type Panel='map'|'book'|'note'|Villager;
const lines:Record<Villager,string>={
  may:'ดอกไม้ในสวนสีสวยจัง อยากเอาไปปักลายบนหมวกเลย',
  ruang:'เห็นผึ้งตัวจิ๋วไหมครับ พวกเขามาหาน้ำหวานตั้งแต่เช้าเลย',
  rose:'วันนี้ฉันกำลังจัดช่อดอกไม้ให้คนที่เดินผ่านตรอกนี้ค่ะ',
  muang:'ได้กลิ่นอะไรไหมจ๊ะ ซุปหม้อใหม่เริ่มหอมแล้ว',
  ton:'ลองเอาผักต่างชนิดไปผสมที่เรือนกระจกดูสิ อาจเจอต้นพิเศษก็ได้นะ',
  saithan:'มองผ่านสะพานลงไปสิ ปลาตัวเล็กชอบว่ายทวนกระแสน้ำ',
  win:'เสียงกังหันหมุนนี่แหละ เสียงเพลงของโรงสีเรา',
  shopkeeper:'ยินดีต้อนรับจ้ะ แวะมาดูเมล็ดพันธุ์ที่ร้านได้เสมอนะ',
};
const remarks:Record<Villager,[string,string,string,string]>={
  may:['ผ้าชุดใหม่แห้งพอดีเลย ลองจับดูสิ นุ่มไหม','แสงเย็นทำให้ด้ายสีฟ้าดูม่วงนิด ๆ เลยนะ','ขอเย็บกระดุมเม็ดนี้ให้เสร็จแล้วจะไปพักแล้วล่ะ','คราวหน้ามาช่วยฉันเลือกสีด้ายให้หมวกใบใหม่หน่อยนะ'],
  ruang:['ผึ้งกลับรังมาพร้อมเกสรเต็มขาเลยครับ','พอแดดอ่อน ผึ้งก็ทยอยกลับบ้านเหมือนกันครับ','ฟังสิครับ รังข้างหน้าต่างเงียบสนิทเลย','ผมจำเสียงฝีเท้าคุณได้แล้ว ผึ้งก็คงจำได้เหมือนกัน'],
  rose:['ดอกเล็ก ๆ ที่ริมทางพอรวมกันแล้วได้ช่อใหญ่เลยค่ะ','ฉันชอบสีดอกไม้ตอนพระอาทิตย์ใกล้ตกที่สุดค่ะ','กำลังตัดก้านดอกไม้แช่น้ำไว้ให้สดถึงเช้าค่ะ','ถ้าจัดช่อให้คุณ ฉันอยากเลือกสีที่เหมือนสวนของคุณค่ะ'],
  muang:['ลองดมดูสิจ๊ะ เดาออกไหมว่าใส่ผักอะไรในซุป','เย็นนี้ขนมปังกับซุปร้อน ๆ คงเข้ากันดีนะ','ครัวปิดแล้วจ้ะ แต่ยังมีเก้าอี้ให้นั่งคุยนะ','เห็นหน้าเธอทีไร ป้าก็นึกสูตรใหม่ได้ทุกที'],
  ton:['เมล็ดจากต้นเดียวกัน บางทีก็งอกไม่พร้อมกันนะ','ต้องจดไว้ก่อนว่าเช้านี้ต้นไหนแตกใบใหม่','ก่อนนอนผมชอบเรียงป้ายชื่อเมล็ดสำหรับพรุ่งนี้','ถ้าเจอต้นกล้าแปลก ๆ ในสวน เล่าให้ผมฟังด้วยนะ'],
  saithan:['ใต้สะพานมีเงาไม้ให้ปลาหลบแดดด้วยนะ','เห็นแสงบนผิวน้ำไหม เหมือนปลาตัวเล็กกระโดดเลย','วันนี้เก็บเบ็ดแล้ว มานั่งฟังเสียงน้ำตกด้วยกันสิ','วันไหนอยากนั่งเงียบ ๆ มาหาฉันที่ริมลำธารได้นะ'],
  win:['วันนี้โม่แป้งได้ละเอียดดีทีเดียว','ลมเย็นมาแล้ว ใบพัดหมุนคล่องเลย','ปัดฝุ่นแป้งทั้งวัน ยังติดปลายจมูกอยู่ไหม','แวะมาทีไร โรงสีก็คึกคักทุกทีเลยนะ'],
  shopkeeper:['กำลังเรียงผลไม้ตามสีอยู่เลยจ้ะ','แสงเย็นทำให้แอปเปิลดูแดงขึ้นนะว่าไหม','กำลังนับถุงเมล็ดสำหรับพรุ่งนี้จ้ะ','ฉันรอฟังเรื่องจากสวนของเธออยู่พอดีเลย']
};
type Props={
  memories:()=>void;
  business:(tab:'CREEK'|'STALL'|'COMMUNITY')=>void;
  job:JobHandler;
  state:GameState;night:boolean;light:()=>void;panel?:Panel;show:(p?:Panel)=>void;
  locate:(id:Villager)=>void;visit:(d?:Door|'market',quick?:boolean)=>void;give:(id:Villager,g:Gift)=>void;reset:()=>void;
}
export function VillageUI({memories,business,job,state,night,light,panel,show,locate,visit,give,reset}:Props){
  const [gift,pick]=useState<Gift>();
  const [previous,remember]=useState(state.bonds);
  // Retain the pre-conversation rank until the dialog closes.
  useEffect(()=>{if(!panel || !Object.hasOwn(residents,panel))remember(state.bonds)},[panel,state.bonds]);
  const close=()=>{pick(undefined);show()};
  const id=panel && Object.hasOwn(residents,panel)?panel as Villager:undefined;
  const where=state.locationId;
  const label=where==='plaza'?'ลานจันทร์เสี้ยว':where==='creek'?'สวนริมห้วย':where==='kitchen'?'โรงครัว':places[where][0];
  function profile(n:Villager){
    const b=state.bonds[n],h=hearts(b.score);
    const [name,role]=residents[n],plan=schedule(n,state.timePhase,!!gathering(state));
    return <article className="bond" key={n}>
      <div className="friend-portrait" aria-hidden><PaperDoll avatar={residents[n][3]} close/></div>
      <b>{name} · {role}</b>
      {jobIds.map(id=>jobs[id].owner===n && current(state,id)?.claimed===false &&
        <p key={id}>📌 {jobs[id].title}</p>)}
      <div><span className="hearts">{'♥'.repeat(h)}{'♡'.repeat(5-h)}</span> {ranks[h]} · {b.score}/100</div>
      <div className="bond-track"><div style={{width:b.score+'%'}}/></div>
      <p>ชอบ{CROP_MAP[favorites[n]].nameTh} · {gathering(state)?'อยู่ที่ลานน้ำพุ':plan.inside?'อยู่ใน'+places[plan.home][0]:state.timePhase==='MORNING'?'หน้า'+places[plan.home][0]:state.timePhase==='AFTERNOON'?'ลานและตลาด':'เดินเล่นในหมู่บ้าน'}</p>
      <p>♥ สินค้าโปรด · {tastes[n].map(r=>recipes[r].name).join(' · ')}</p>
      {h<5 && <small>ถัดไป {levels[h+1]} คะแนน · {benefits[h+1]}{h>=1?' (เตรียมไว้สำหรับเฟสถัดไป)':''}</small>}
      {panel==='book' && <div className="bond-actions">
        <small>{b.talk===state.day?'ทักแล้ว':'ยังไม่ได้ทัก'} · {b.gift===state.day?'ให้ของแล้ว':'ยังไม่ได้ให้ของ'}</small>
        <button onClick={()=>locate(n)}>ไปหา{name}</button>
      </div>}
    </article>
  }
  return <>
    <nav className={'town-nav '+(where==='garden'?'at-garden':'')}>
      <button onClick={()=>show('map')} aria-label="แผนที่หมู่บ้าน"><Map size={19}/><span>{where==='garden'?'หมู่บ้าน':label}</span></button>
      <button onClick={()=>show('book')} aria-label="สมุดชาวบ้าน"><BookHeart size={20}/>{(today(state)||state.journal.claimed.length>state.journal.seen.length+state.journal.skipped.length)&&<span aria-hidden>✦</span>}</button>
      {where!=='garden' && <>
        <button onClick={light} aria-label={night?'ดูแสงกลางวัน':'ดูแสงกลางคืน'}>{night?<Sun size={19}/>:<Moon size={19}/>}</button>
        <button onClick={reset} aria-label="กลับลานน้ำพุ"><Home size={19}/></button>
      </>}
    </nav>
    {panel && <ModalShell panelClassName="friend-panel" onClose={close} ariaLabel="หมู่บ้านลูน่า" maxWidthClass={panel==='map'?'max-w-4xl':'max-w-lg'}>
      <div className="town-panel">
        <header><strong>{id?residents[id][0]:panel==='book'?'สมุดชาวบ้าน':panel==='map'?'แผนที่หมู่บ้านลูน่า':'สมุดเจ้าบ้าน'}</strong>
        <button onClick={close} aria-label="ปิดหน้าต่างหมู่บ้าน"><X/></button></header>
        {panel==='map' && <>
          {state.journal.claimed.includes('stamp-doorstep')&&<button className="memory-entry" onClick={memories}>🐾 ความทรงจำของโมจิ</button>}
        {today(state)&&<button className="memory-entry" onClick={memories}>งานที่น้ำพุ · {today(state)?.title}</button>}
          <img src={night?nightMap:dayMap} alt="ภาพต้นแบบหมู่บ้านลูน่า"/>
          <p>อยู่ที่ {label} · เลือกจุดหมายเพื่อเดินไป แล้วกดเข้าเมื่อถึงประตู</p>
          {state.visited.some(d=>d!==where)&&<>
            <p>ทางลัดฟรี · สถานที่ที่เคยเข้าแล้ว</p>
            <div className="directions">{state.visited.filter(d=>d!==where).map(d=>
              <button key={d} onClick={()=>visit(d,true)}>ไปทันที · {places[d][0]}</button>)}</div>
            <p>เดินสำรวจ</p>
          </>}
          <div className="directions">
            <button onClick={()=>visit()}>ลานน้ำพุ{current(state,'basket')?.progress===0?' · 📌 ตะกร้าริมสะพาน':''}</button>
            <button onClick={()=>{close();business('CREEK')}}>ข้ามสะพาน · สวนริมห้วย</button>
            <button onClick={()=>{close();business('STALL')}}>ทางใต้ · แผงขาย</button>
            <button onClick={()=>visit('market')}>ตลาดชุมชน</button>
            {doors.map(d=><button key={d.id} onClick={()=>visit(d.id)} disabled={where===d.id}>
              <i style={{background:d.color}}/>{d.name}</button>)}
          </div>
        </>}
        {panel==='book' && <><button className="memory-entry" onClick={memories}>สมุดความทรงจำ · {state.journal.claimed.length} ตรา</button>
        {today(state)&&<button className="memory-entry" onClick={memories}>งานที่น้ำพุ · {today(state)?.title}</button>}
        <p>ทัก +1 · ให้ของ +2 หรือของโปรด +4 วันละครั้งต่อคน · ส่งงาน +5 ต่อใบ</p>{ids.map(profile)}</>}
        {panel==='note' && Object.hasOwn(residents,where) && <>{profile(where as Villager)}<JobBoard state={state} job={job} owner={where as Villager}/><p>{lines[where as Villager]}</p></>}
        {['win','muang','ruang','saithan'].includes(id??(panel==='note'?where:''))&&
          <div className="directions"><button onClick={()=>{close();business('COMMUNITY')}}>งานชุมชน · สวนริมห้วย</button></div>}
        {id && <>
          {profile(id)}
          <JobBoard state={state} job={job} owner={id}/>
          {recall(state.journal,id)&&<p className="friend-recall">💭 {recall(state.journal,id)}</p>}
          <p className="greeting">{hearts(state.bonds[id].score)?'ดีใจที่ได้เจอกันอีกนะ '+(state.avatar?.name??'เพื่อน')+'! ':''}{state.timePhase==='MORNING'?lines[id]:remarks[id][state.timePhase==='AFTERNOON'?0:state.timePhase==='EVENING'?1:2]}</p>
          {hearts(state.bonds[id].score)>0 && <p>{remarks[id][3]}</p>}
          {hearts(state.bonds[id].score)>hearts(previous[id].score) &&
            <p role="status" className="bond-up">♥ สนิทกับ{residents[id][0]}ขึ้นแล้ว · {ranks[hearts(state.bonds[id].score)]}</p>}
          {state.bonds[id].gift===state.day?<p role="status">{previous[id].gift!==state.day?'ขอบคุณสำหรับของขวัญนะ ♥':'วันนี้ให้ของแล้ว ขอบคุณนะ ♥'}</p>:gift?
            <div><p>ให้{CROP_MAP[gift.crop].nameTh}{gift.quality==='golden'?'สีทอง':''} 1 ชิ้นแก่{residents[id][0]} (+{favorites[id]===gift.crop?4:2}) ใช่ไหม?</p>
            <button onClick={()=>{give(id,gift);pick(undefined)}}>ยืนยันให้ของ</button> <button onClick={()=>pick(undefined)}>ยกเลิก</button></div>:
            <><b>เลือกของขวัญจากตะกร้า</b><div className="directions">
            {CROPS.flatMap(c=>(['normal','golden'] as const).map(quality=>
              state.harvested[c.id]?.[quality]>0?<button key={c.id+quality} onClick={()=>pick({crop:c.id,quality})}>{c.nameTh}{quality==='golden'?' ★':''} ×{state.harvested[c.id][quality]}</button>:null))}
            </div>{!Object.values(state.harvested).some(v=>v.normal||v.golden) && <p>ยังไม่มีผักในตะกร้า</p>}</>}
          <button className="farewell" onClick={close}>ไว้คุยกันนะ</button>
        </>}
      </div>
    </ModalShell>}
  </>
}

export function LightTown({state,night,use}:{state:GameState;night:boolean;use:(s:Stop)=>void}){
  const d=state.locationId;
  const tasks:Partial<Record<Door,Stop['task'][]>>={home:['sleep','closet'],shop:['SHOP'],hall:['ORDERS'],library:['ALMANAC'],glass:['HYBRID']};
  const names:Record<string,string>={sleep:'เข้านอน',closet:'ตู้เสื้อผ้า',SHOP:'ร้านค้า',ORDERS:'กระดานงาน',ALMANAC:'สมุดพืช',HYBRID:'โต๊ะผสมพันธุ์',note:'สมุดเจ้าบ้าน'};
  const base={x:0,z:0,name:'',verb:''};
  return <div className="light-town" style={{backgroundImage:'url('+(night?nightMap:dayMap)+')'}}>
    <section className="town-panel directions">
      {d==='creek'||d==='kitchen'?<>
        <button onClick={()=>use({...base,task:'CREEK'})}>สวนริมห้วยและโรงครัว</button>
        <button onClick={()=>use({...base,task:'exit'})}>{d==='kitchen'?'ออกไปสวนริมห้วย':'ข้ามสะพานกลับหมู่บ้าน'}</button>
      </>:d==='plaza'?doors.map(p=><button key={p.id} onClick={()=>use({...base,door:p.id})}>{p.name}</button>):<>
        {(tasks[d]??['note']).map(task=><button key={task} onClick={()=>use({...base,task})}>{names[task!]}</button>)}
        <button onClick={()=>use({...base,task:'exit'})}>ออกจากห้อง</button></>}
      {d==='plaza'&&today(state)&&<button className={'party-'+state.season} onClick={()=>use({...base,task:'festival'})}>{today(state)?.stamp} งานที่น้ำพุ · {today(state)?.title}</button>}
      {d==='plaza'&&<><button onClick={()=>use({...base,task:'CREEK'})}>ข้ามสะพาน · สวนริมห้วย</button>
      <button onClick={()=>use({...base,task:'STALL'})}>แผงขายทิศใต้</button></>}
      {['plaza','ton','muang','rose','win','library'].includes(d)&&<button onClick={()=>use({...base,task:'market'})}>ตลาดชุมชน</button>}
      {d==='plaza' && current(state,'basket')?.progress===0 && <button onClick={()=>use({...base,task:'basket'})}>เก็บตะกร้าริมสะพาน</button>}
      {ids.filter(n=>{const s=schedule(n,state.timePhase,!!gathering(state));return s.inside?s.home===d:d==='plaza'}).map(n=><button key={n} onClick={()=>use({...base,npc:n})}>ทัก {residents[n][0]}</button>)}
    </section>
  </div>
}
