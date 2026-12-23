import {useEffect,useState} from 'react';
import {BookOpen,ChevronRight,MoonStar,BookHeart,X} from 'lucide-react';
import {stories,today,type Chapter,type Choice,type Speaker} from '../game/stories';
import {residents} from '../game/residents';
import {soundFX} from '../game/sound';
import type {GameState} from '../game/types';
import {ModalShell} from './ModalShell';
import {PetSprite} from './StorybookArt';
import {PaperDoll} from './Wardrobe';
import './stories.css';

const voices:Record<Speaker,[string,number]>={
  mochi:['#994c28',698],may:['#885289',523],ruang:['#865815',330],rose:['#ad4661',587],
  muang:['#974834',392],ton:['#3f744b',440],saithan:['#237476',494],win:['#525990',349],shopkeeper:['#624788',659]
};
type Props={state:GameState;act:(choice:Choice)=>void};
export function StoryScene({state,act,chapter,replay}:{chapter:Chapter;replay?:()=>void}&Props){
  const [page,turn]=useState(0);
  const i=replay?page:state.journal.cursor;
  const [who,line]=chapter.lines[i];
  const [color,note]=voices[who];
  const last=i===chapter.lines.length-1;
  useEffect(()=>{if(state.soundEnabled)soundFX.storyNote(note)},[chapter,i,note,state.soundEnabled]);
  function close(){
    if(replay)replay();
    else act('skip');
  }
  function next(){
    if(!replay)return act('next');
    if(!last)return turn(i+1);
    act({read:chapter.storyId});
    replay();
  }
  return <ModalShell onClose={close} ariaLabel={chapter.title} maxWidthClass="max-w-2xl" zIndexClass="z-[150]"
    panelClassName="memory-panel" backdropClassName="memory-night" closeOnBackdrop={false}>
    <div className="memory-page">
      <header><MoonStar size={22}/><strong>{chapter.title}</strong><small>{i+1} / {chapter.lines.length}</small></header>
      <div className="memory-line" aria-live="polite" aria-atomic>
        <div className="memory-face" key={who} aria-hidden style={{borderColor:color}}>
          {who==='mochi'?<PetSprite petId="mochi" size={90}/>:<PaperDoll avatar={residents[who][3]} close/>}
        </div>
        <div><b style={{color}}>{who==='mochi'?'โมจิ':residents[who][0]}</b>
        <p>{line.replace('{name}',state.avatar?.name||'เพื่อนรัก')}</p></div>
      </div>
      <div className="memory-stamp">{chapter.stamp} ตราในสมุดความทรงจำ · เก็บแล้ว</div>
      <footer>
        {!replay&&<button onClick={()=>act('off')}>ปิดเรื่องทั้งหมด</button>}
        <button onClick={close}>{replay?'กลับสมุด':'ข้ามฉาก'}</button>
        <button data-modal-initial-focus onClick={next}>{last?'จบตอน':'ถัดไป'}<ChevronRight size={18}/></button>
      </footer>
    </div>
  </ModalShell>;
}
export function Memories({state,act,close}:Props&{close:()=>void}){
  const [read,open]=useState<Chapter>();
  const j=state.journal;
  const event=today(state);
  const available=stories.filter(c=>j.claimed.includes(c.rewardId));
  const upcoming=stories.find(c=>!available.includes(c)&&c.trigger==='heart');
  return <>
    <ModalShell onClose={close} ariaLabel="สมุดความทรงจำ" maxWidthClass="max-w-lg" zIndexClass="z-[120]" panelClassName="memory-panel">
      <section className="memory-page memory-book">
        <header><BookOpen size={22}/><strong>สมุดความทรงจำ</strong><small>{available.length} / {stories.length}</small>
        <button aria-label="ปิดสมุดความทรงจำ" onClick={close}><X size={22}/></button></header>
        <button className="memory-switch" onClick={()=>act(j.off?'on':'off')}>{j.off?'เปิดเรื่องอัตโนมัติ':'ปิดเรื่องทั้งหมด'}</button>
        <p>ข้ามหรือปิดเรื่องก็ได้ตราครบเสมอ บทสอนของโมจิแยกจากเรื่องเล่า</p>
        {event&&<div className="memory-post">
          <b>วันนี้ที่น้ำพุ · {event.title}</b>
          {j.cards.includes(event.storyId)?<p>ส่งแล้ว · เก็บโปสการ์ด {event.stamp} ไว้ในสมุดแล้ว</p>:
          <button onClick={()=>act('join')}>{event.trigger==='birthday'?'ลงชื่อในการ์ดวันเกิด':'ฝากคำอวยพรประจำฤดู'} · รับโปสการ์ด</button>}
        </div>}
        {state.weather==='STARFALL'&&<p>จดหมายจากหอดูดาว · คืนนี้ลองหาคู่พริกกับมะเขือเทศ</p>}
        <div className="memory-list">
          {[...available].sort((a,b)=>Number(b===event)-Number(a===event)).map(c=>
            <button key={c.storyId} onClick={()=>open(c)}><span>{c.stamp}</span>
            <strong>{c.title}{j.cards.includes(c.storyId)&&" · 💌"}</strong><small>{j.seen.includes(c.storyId)?'อ่านซ้ำ':j.skipped.includes(c.storyId)?'ข้ามไว้':'เปิดอ่าน'}</small></button>)}
        </div>
        <h3><BookHeart size={18}/> เรื่องที่รอเราอยู่</h3>
        {!j.claimed.includes('stamp-basket')&&<p>ขายผักครั้งแรกที่ร้านลูน่า</p>}
        {!j.claimed.includes('stamp-moon')&&<p>ผสมพันธุ์พืชสำเร็จครั้งแรก</p>}
        {upcoming&&<p>สนิทกับชาวบ้านให้ถึง 1 หัวใจเพื่ออ่านเรื่องของแต่ละคน</p>}
        <p>วันที่ 3 และ 6 มีงานวันเกิด วันที่ 7 มีงานประจำฤดูที่น้ำพุ</p>
        <p>ลองขายสินค้าที่แผง หรือรอคืนดาวตกเพื่อพบเรื่องพิเศษ</p>
      </section>
    </ModalShell>
    {read&&<StoryScene state={state} act={act} chapter={read} replay={()=>open(undefined)}/>}
  </>;
}
