import {Token} from './ModelView';
import {Album,Letter,Portrait} from './Album';
import {recall} from '../game/friendStories';
import {Component,lazy,Suspense,useEffect,useRef,useState,type ReactNode} from 'react';
import {BookOpen,ChevronRight,MoonStar,X} from 'lucide-react';
import {stories,today,type Chapter,type Choice,type Speaker} from '../game/stories';
import {residents} from '../game/residents';
import {soundFX} from '../game/sound';
import type {GameState} from '../game/types';
import {ModalShell} from './ModalShell';
import {PetSprite} from './StorybookArt';
import {AvatarPortrait} from './Wardrobe';
import {moodFor,promptFor,type Shot} from '../game/storyDirection';
import './stories.css';

const Stage=lazy(()=>import('../world/StoryStage'));
class StageBoundary extends Component<{children:ReactNode;fallback:ReactNode}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?this.props.fallback:this.props.children}
}
function Cinema({world,shot}:{world:boolean;shot:Shot}){
  const avatar=residents[shot.partner][3];
  const flat=<div className="story-cast" data-pet={shot.speaker==='mochi'} key={shot.beat}>
    {shot.avatar&&<div><AvatarPortrait avatar={shot.avatar}/></div>}
    <div><PetSprite petId="mochi" size={155} sleeping={shot.speaker==='mochi'&&shot.mood==='bright'}/></div>
    <div><AvatarPortrait avatar={{...avatar,faceIds:{...avatar.faceIds,
      mouth:shot.mood==='startled'?2:shot.mood==='bright'?0:avatar.faceIds.mouth,
      eyes:shot.mood==='shy'?2:avatar.faceIds.eyes}}}/></div>
  </div>;
  return <div aria-hidden className="story-stage" data-venue={shot.venue} data-night={shot.night} data-mood={shot.mood} data-talking={shot.speaker==='mochi'}>
    {/^(festival-|birthday-)/.test(shot.beat)&&<div className="story-bunting">
      {Array.from({length:17},(_,i)=><i key={i} style={{marginTop:10*Math.sin(i*Math.PI/8)}}/>)}
    </div>}
    {shot.beat.startsWith('doorstep')&&<div className="story-drizzle"/>}
    <span key={shot.beat} className="mood-spark">{shot.mood==='startled'?'!':shot.mood==='bright'?'♥':shot.mood==='curious'?'?':'✦'}</span>
    {world?<StageBoundary fallback={flat}><Suspense fallback={<div className="scene-loading">กำลังเปิดเรื่อง…</div>}><Stage shot={shot}/></Suspense></StageBoundary>:flat}
  </div>;
}

const voices:Record<Speaker,[string,number]>={
  mochi:['#994c28',698],may:['#885289',523],ruang:['#865815',330],rose:['#ad4661',587],
  muang:['#974834',392],ton:['#3f744b',440],saithan:['#237476',494],win:['#525990',349],shopkeeper:['#624788',659]
};
type Props={night?:boolean;world:boolean;state:GameState;act:(choice:Choice)=>void};
export function StoryScene({world,night,state,act,chapter,replay}:{chapter:Chapter;replay?:()=>void}&Props){
  const [page,turn]=useState(0);
  const i=replay?page:state.journal.cursor;
  const [who,original]=chapter.lines[i];
  const nextButton=useRef<HTMLButtonElement>(null);
  const [trial,choose]=useState<number>();
  const prompt=promptFor(chapter);
  const picked=replay?trial:state.journal.answers[chapter.storyId];
  const question=prompt?.at===i?prompt:undefined;
  const answer=picked!==undefined?question?.options[picked]:undefined;
  const finale=chapter.trigger==='finale';
  const memory=who!=='mochi'&&i===0&&chapter.storyId.startsWith('promise-')?recall(state.journal,who):undefined;
  const line=answer?.[1]??memory??original;
  const partner=who==='mochi'?chapter.lines.slice(i).find(([p])=>p!=='mochi')?.[0]??chapter.lines.find(([p])=>p!=='mochi')?.[0]:who;
  const venue=finale||chapter.trigger==='festival'||chapter.trigger==='birthday'?'plaza':
    chapter.storyId==='doorstep'?'door':chapter.trigger==='kitchen'?'muang':
    chapter.trigger==='heart'||chapter.storyId==='stitch'?partner:'garden';
  const shot:Shot={avatar:state.avatar,venue:venue??'garden',speaker:who,partner:partner&&partner!=='mochi'?partner:'shopkeeper',
    mood:answer?.[2]??moodFor(chapter,i),beat:chapter.storyId+i+(answer?.[0]??''),
    night:finale||chapter.trigger==='stars'||chapter.storyId==='moon'||chapter.storyId==='doorstep'||(night??state.timePhase==='NIGHT')};
  function reply(index:number){
    choose(index);
    act({answer:chapter.storyId,index});
    nextButton.current?.focus({preventScroll:true});
  }
  const [color,note]=voices[who];
  const last=i===chapter.lines.length-1;
  useEffect(()=>{if(state.soundEnabled)soundFX.storyNote(note)},[chapter,i,note,state.soundEnabled,answer]);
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
    <div className="memory-page story-frame">
      {finale&&i>=4?<Portrait state={state}/>:<Cinema shot={shot} world={world}/>}
      <header><MoonStar size={22}/><strong>{chapter.title}</strong><small>{i+1} / {chapter.lines.length}</small></header>
      <div className="memory-line" aria-live="polite" aria-atomic>
        <div className="memory-face" key={who} aria-hidden style={{borderColor:color}}>
          {who==='mochi'?<PetSprite petId="mochi" size={90}/>:<AvatarPortrait avatar={residents[who][3]} close/>}
        </div>
        <div><b style={{color}}>{who==='mochi'?'โมจิ':residents[who][0]}</b>
        <p>{line.replace('{name}',state.avatar?.name||'เพื่อนรัก')}</p></div>
      </div>
      {finale&&i===2&&<Letter state={state} act={act}/>}
      {finale&&i>=4&&state.journal.letter&&<p className="story-response">“{state.journal.letter}”</p>}
      {question&&!answer&&<div className="story-options" role="group" aria-label="เลือกคำตอบ">
        {question.options.map(([label],index)=><button key={label} onClick={()=>reply(index)}>{label}</button>)}
      </div>}
      {answer&&<div className="story-response">คุณตอบ · {answer[0]}</div>}
      <div className="memory-stamp"><Token icon={chapter.stamp}/> ตราในสมุดความทรงจำ · เก็บแล้ว</div>
      <footer>
        {!replay&&<button onClick={()=>act('off')}>ปิดเรื่องทั้งหมด</button>}
        <button onClick={close}>{replay?'ข้ามและกลับสมุด':'ข้ามฉาก'}</button>
        <button ref={nextButton} data-modal-initial-focus onClick={next}>{last?'จบตอน':'ถัดไป'}<ChevronRight size={18}/></button>
      </footer>
    </div>
  </ModalShell>;
}
export function Memories({world,night,state,act,close}:Props&{close:()=>void}){
  const [read,open]=useState<Chapter>();
  const j=state.journal;
  const event=today(state);
  const available=stories.filter(c=>j.claimed.includes(c.rewardId));

  return <>
    <ModalShell onClose={close} ariaLabel="สมุดความทรงจำ" maxWidthClass="max-w-lg" zIndexClass="z-[120]" backdropClassName="bg-[#2a201b]/75 backdrop-blur-xs" panelClassName="memory-panel">
      <section className="memory-page memory-book">
        <header><BookOpen size={22}/><strong>สมุดความทรงจำ</strong><small>{available.length} / {stories.length}</small>
        <button aria-label="ปิดสมุดความทรงจำ" onClick={close}><X size={22}/></button></header>
        <button className="memory-switch" onClick={()=>act(j.off?'on':'off')}>{j.off?'เปิดเรื่องอัตโนมัติ':'ปิดเรื่องทั้งหมด'}</button>
        <p>ข้ามหรือปิดเรื่องก็ได้ตราครบเสมอ บทสอนของโมจิแยกจากเรื่องเล่า</p>
        {event&&<Celebrate event={event} state={state} act={act}/>}
        {state.weather==='STARFALL'&&<p>จดหมายจากหอดูดาว · คืนนี้ลองหาคู่พริกกับมะเขือเทศ</p>}
        <Album state={state} act={act} open={open}/>
      </section>
    </ModalShell>
    {read&&<StoryScene night={night} world={world} state={state} act={act} chapter={read} replay={()=>open(undefined)}/>}
  </>;
}

const celebrations={
  SPRING:['โปรยกลีบดอกไม้','🌸','โรสรับกลีบหนึ่งไว้ แล้วทัดให้โมจิตรงปลายหู'],
  SUMMER:['ปล่อยเรือใบไม้','⛵','สายธารโบกมือให้เรือของเราจากอีกฝั่งของน้ำพุ'],
  AUTUMN:['แบ่งอาหารกับเพื่อน','🥧','วินส่งขนมถาดสุดท้ายกลับมา มีป้ายเล็ก ๆ เขียนว่า ของคนแบ่ง'],
  WINTER:['จุดไฟในคืนหนาว','🔥','เมย์ขยับผ้าพันคอให้เหลือที่อีกนิด ทุกคนได้นั่งอุ่นมือด้วยกัน'],
  stars:['หลับตาอธิษฐาน','🌠','พอลืมตาอีกที โมจิยังกุมมือเราไว้แน่น'],
  birthday:['ร้องเพลง เป่าเทียนและมอบของขวัญ','🎁','โมจิช่วยดึงโบออกจากกล่อง ทุกคนปรบมือพร้อมกัน']
};
function Celebrate({event,state,act}:{event:Chapter}&Omit<Props,'world'>){
  const [round,play]=useState(0);
  const card=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(round)card.current?.scrollIntoView({block:'nearest',behavior:'instant'});
  },[round]);
  const kind=event.trigger==='birthday'||event.trigger==='stars'?event.trigger:state.season;
  const [action,icon,result]=celebrations[kind];
  const owned=state.journal.cards.includes(event.storyId);
  function celebrate(){
    if(!owned)act('join');
    play(v=>v+1);
    if(state.soundEnabled)soundFX.playMorningChime();
  }
  return <div ref={card} className={'memory-post party-'+state.season}>
    <b>วันนี้ที่น้ำพุ · {event.title}</b>
    {round>0&&<div key={round} className={'celebration play-'+kind} role="status">
      <div aria-hidden>{[0,1,2,3,4].map(n=><i key={n} style={{animationDelay:n*.13+'s'}}>{n===2||kind==='SPRING'?<Token icon={icon} size={36}/>:kind==='birthday'?'♫':'✦'}</i>)}</div>
      {result}
    </div>}
    {owned&&<p>เก็บโปสการ์ด <Token icon={event.stamp}/> ในสมุดแล้ว</p>}
    <button onClick={celebrate}>{action}{owned?'อีกครั้ง':' · รับโปสการ์ด'}</button>
  </div>
}
