import {Token} from './ModelView';
import {useState} from 'react';
import {ids,levels,type Villager} from '../game/village';
import {residents} from '../game/residents';
import {stories,today,type Chapter,type Choice} from '../game/stories';
import {promptFor} from '../game/storyDirection';
import type {GameState} from '../game/types';
import {AvatarPortrait} from './Wardrobe';
import {PetSprite} from './StorybookArt';

type Props={state:GameState;act:(c:Choice)=>void};
const labels=['ทั้งหมด','เรื่องหลัก','โมจิ','ชาวบ้าน','วันเกิด','เทศกาล','ตอนพิเศษ','โปสการ์ด','รายการโปรด'];
function category(c:Chapter){
  switch(c.trigger){
    case 'heart':return 3;
    case 'birthday':return 4;
    case 'festival':return 5;
    case 'mochi':return 2;
    case 'kitchen':case 'stars':return 6;
    default:return 1;
  }
}
const ranks:Record<string,number>={heart:1,help:3,promise:5};
export function clue(c:Chapter,s:GameState){
  const [key,id]=c.storyId.split('-');
  if(c.trigger==='heart')return residents[id as Villager][0]+' · '+ranks[key]+' หัวใจ';
  if(c.trigger==='mochi')return 'ความรักโมจิ '+({doorstep:2,stitch:3,homecoming:4} as Record<string,number>)[key];
  if(c.trigger==='birthday'||c.trigger==='festival'){
    for(const [i,season] of (['SPRING','SUMMER','AUTUMN','WINTER'] as const).entries())
      for(const dayOfSeason of [3,6,7])if(c.conditions({...s,season,dayOfSeason}))
        return 'วันที่ '+dayOfSeason+' · '+['ใบไม้ผลิ','ร้อน','ใบไม้ร่วง','หนาว'][i];
  }
  if(c.trigger==='finale'){
    const friends=ids.filter(n=>s.bonds[n].score>=levels[3]).length;
    const main=['letter','basket','moon'].filter(id=>s.journal.claimed.includes('stamp-'+id)).length;
    return 'บทหลัก '+main+'/3 · ความรักโมจิ '+Math.min(4,s.pets.mochi.affection)+'/4 · เพื่อน 3 หัวใจ '+friends+'/8 · ผ่าน '+Math.min(4,Math.floor((s.day-1)/7))+'/4 ฤดู';
  }
  return ({letter:'ย้ายเข้า',basket:'ขายผักครั้งแรก',moon:'ผสมพันธุ์สำเร็จ',stars:'คืนดาวตก',table:'ขายสินค้าที่แผงสำเร็จ'} as Record<string,string>)[key];
}
export function Portrait({state:s}:{state:GameState}){
  return <figure className="last-photo" aria-label="ภาพหมู่ใต้แสงจันทร์">
    <div aria-hidden>{ids.map(id=><AvatarPortrait key={id} avatar={residents[id][3]}/>)}</div>
    <div aria-hidden>{s.avatar&&<AvatarPortrait avatar={s.avatar}/>}<PetSprite size={64} petId="mochi"/></div>
    <figcaption>คืนที่เราเดินกลับด้วยกัน · {s.avatar?.name||'ชาวสวน'} และเพื่อน ๆ</figcaption>
  </figure>;
}
export function Letter({state,act}:Props){
  const [text,write]=useState(state.journal.letter);
  return <div className="seed-note">
    <label>ถึงคนที่เปิดซองใบต่อไป
    <textarea value={text} maxLength={120} rows={2} placeholder="ถ้าไม่กล้าเคาะประตู เราจะเปิดไว้ให้นะ" onChange={e=>write(e.target.value)}/></label>
    <button disabled={!text.trim()||text.trim()===state.journal.letter} onClick={()=>act({letter:text})}>
      {text&&text.trim()===state.journal.letter?'เก็บในซองแล้ว':'เก็บข้อความในซอง'}</button>
    <small>เก็บในเซฟบนเครื่องเท่านั้น · ข้ามได้</small>
  </div>;
}
export function Album({state,act,open}:Props&{open:(c:Chapter)=>void}){
  const [tab,pick]=useState(0);
  const [resident,filter]=useState('');
  const j=state.journal,event=today(state);
  const has=(c:Chapter)=>j.claimed.includes(c.rewardId);
  const list=stories.filter(c=>tab===0||category(c)===tab||tab===7&&['birthday','festival','finale','stars'].includes(c.trigger)||tab===8&&j.favorites.includes(c.storyId))
    .filter(c=>tab!==3||!resident||c.storyId.endsWith('-'+resident));
  const ready=(c:Chapter)=>tab===7&&c.trigger!=='finale'?j.cards.includes(c.storyId):has(c);
  const done=list.filter(ready).length;
  const rank=(c:Chapter)=>!ready(c)?9:event===c?-3:c.trigger==='finale'?-2:j.seen.includes(c.storyId)?3:j.skipped.includes(c.storyId)?2:0;
  return <>
    <nav className="album-tabs" aria-label="หมวดความทรงจำ">
      {labels.map((label,i)=><button key={label} aria-pressed={tab===i} onClick={()=>pick(i)}>{label}</button>)}
    </nav>
    {tab===3&&<select aria-label="เลือกชาวบ้าน" value={resident} onChange={e=>filter(e.target.value)}>
      <option value="">ทุกคน</option>{ids.map(n=><option key={n} value={n}>{residents[n][0]}</option>)}
    </select>}
    {tab!==8&&<div className="album-progress"><progress value={done} max={list.length}/>{done}/{list.length} · {Math.round(100*done/list.length)}%</div>}
    {tab===8&&!list.length&&<p>แตะดาวข้างเรื่องที่อยากเก็บไว้อ่านอีกครั้ง</p>}
    {tab===7&&j.claimed.includes('stamp-envelope')&&<><Portrait state={state}/><Letter state={state} act={act}/></>}
    <div className="memory-list">
      {list.sort((a,b)=>rank(a)-rank(b)).map(c=>{
        const fav=j.favorites.includes(c.storyId),known=ready(c);
        const actor=c.lines.find(([p])=>p!=='mochi')?.[0];
        return <div className={'album-row group-'+category(c)} key={c.storyId}>
          <button disabled={!known} onClick={()=>open(c)} data-story={c.storyId}>
            <span aria-hidden>{known&&c.trigger==='heart'&&actor&&actor!=='mochi'?<AvatarPortrait avatar={residents[actor][3]} close/>:known?<Token icon={c.stamp}/>:"?"}</span>
            <strong>{c.title}
            <small className="story-saved">{tab===7&&!known&&c.trigger!=='finale'?'ร่วมงานที่น้ำพุ · ':''}{clue(c,state)}</small>
            {known&&j.answers[c.storyId]!==undefined&&<small className="story-saved">คุณตอบ · {promptFor(c)?.options[j.answers[c.storyId]][0]}</small>}</strong>
            <small>{!known?'🔒':tab===7?'เปิดการ์ด':j.seen.includes(c.storyId)?'อ่านซ้ำ':j.skipped.includes(c.storyId)?'ข้ามไว้':'ใหม่'}</small>
          </button>
          {known&&<button className="save-star" aria-label={'โปรด · '+c.title} aria-pressed={fav} onClick={()=>act({favorite:c.storyId})}>{fav?'★':'☆'}</button>}
        </div>;
      })}
    </div>
  </>;
}
