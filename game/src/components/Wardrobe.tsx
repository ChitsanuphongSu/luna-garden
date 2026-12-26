import {useReducedMotion} from '../game/preferences';
import {Component,lazy,Suspense,useState,useRef,useEffect,type ReactNode} from 'react';
import {Sparkles,ArrowLeft,Check,Dices,RotateCcw,RotateCw,Smile,Sprout,UserRound,ZoomIn,ZoomOut} from 'lucide-react';
import {nameInfo,nameLimit,normalizeAvatar,faceKeys,faceStyles,irisColors,irisNames,type FaceIds,colors,keys,names,wardrobe,starterFor,randomAvatar,skinNames,tones,type Avatar,type Part} from '../game/avatar';
import {AccessoriesPanel} from './Accessories';
import {OutfitArt} from './OutfitArt';
import {duration,type Gesture,type Cue} from '../world/fittingMotion';
import {ModelView} from './ModelView';

import './wardrobe.css';

function needsIllustration(){
  try{
    const gl=document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !gl;
  }catch{return true}
}
const Preview=lazy(()=>import('../world/FittingRoom'));
const labels={extras:'ประดับ',face:'ใบหน้า',skin:'ร่างกาย',hair:'ทรงผม',hat:'หมวก',top:'เสื้อ',bottom:'ท่อนล่าง',shoes:'รองเท้า'};


class Boundary extends Component<{children:ReactNode;fail:()=>void}>{
  state={error:false};
  static getDerivedStateFromError(){return {error:true}}
  componentDidCatch(){this.props.fail()}
  render(){return this.state.error?null:this.props.children}
}

function FaceEditor({value,change}:{value:FaceIds;change:(next:FaceIds)=>void}){
  const titles={eyes:'รูปตา',brows:'คิ้ว',mouth:'ปาก',cheeks:'แก้ม'};
  return <div className="face-editor">
    {faceKeys.map(k=><div className="pick" key={k}>
      <b>{titles[k]}</b><div>{faceStyles[k].map((label,i)=>
        <button key={label} aria-pressed={value[k]===i} onClick={()=>change({...value,[k]:i})}>
          {label}{value[k]===i&&<Check size={14}/>}
        </button>)}</div></div>)}
    <div className="pick"><b>สีตา</b><div className="paints">
      {irisColors.map((color,i)=><button key={color} aria-label={irisNames[i]} title={irisNames[i]}
        style={{backgroundColor:color}} aria-pressed={value.iris===i} onClick={()=>change({...value,iris:i})}>
        {value.iris===i&&<Check size={16}/>}</button>)}
    </div></div>
  </div>
}

export function AvatarPortrait({avatar,close=false}:{avatar:Avatar;close?:boolean}){
  return <ModelView kind="portrait" avatar={avatar} close={close} size={180} className="w-full h-full"/>;
}

type Props={night:boolean;season:import('../game/types').Season;mode:'new'|'legacy'|'edit';initial:Avatar;confirm:(a:Avatar)=>void;back:()=>void};
export function Wardrobe({night,season,mode,initial,confirm,back}:Props){
  const reduced=useReducedMotion();
  const [a,set]=useState(initial),[part,tab]=useState<Part|'skin'|'face'|'extras'>('skin');
  const [angle,turn]=useState(-.13),[close,zoom]=useState(false),[flat,light]=useState(needsIllustration);
  const [draftName,rename]=useState(initial.name??'');
  const identity=nameInfo(draftName);
  const invalid=identity.length>nameLimit||!!(draftName.trim()&&!identity.name);
  const nameInput=useRef<HTMLInputElement>(null);
  const [cue,play]=useState<Cue|null>(null);
  const [finishing,finish]=useState(false);
  const timer=useRef<number|undefined>(undefined);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  function tryOn(next:Avatar,gesture:Gesture){
    set(next);
    play(flat||reduced?null:{gesture});
  }
  function enter(next:Avatar){
    if(timer.current!==undefined)return;
    if(invalid){
      tab('skin');
      requestAnimationFrame(()=>nameInput.current?.focus());
      return;
    }
    const saved=normalizeAvatar({...next,name:identity.name});
    if(flat||reduced){confirm(saved);return}
    set(next);
    zoom(false);
    turn(-.09);
    play({gesture:'wave'});
    finish(true);
    timer.current=window.setTimeout(()=>{
      timer.current=undefined;
      confirm(saved);
      finish(false);
      play(null);
    },duration.wave*1000);
  }
  const drag=useRef<number|null>(null);
  const accessories=part==='extras',face=part==='face',skin=part==='skin',palette=skin?tones:colors;
  const choices=face||accessories?[]:skin?['ชาย','หญิง']:wardrobe[a.bodyId][part];
  const selected=face||accessories?-1:skin?Number(a.bodyId==='girl'):a.partIds[part];
  const rotate=(delta:number)=>{play(null);turn(v=>v+delta)};
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(timer.current!==undefined||e.isComposing||e.target instanceof HTMLInputElement)return;
      if(!flat&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))rotate(e.key==='ArrowLeft'?-.4:.4);
      if(e.key==='Escape'&&mode!=='legacy')back();
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[back,mode,flat]);
  return <main data-wardrobe="" className="dressing" inert={finishing} aria-busy={finishing}>
    <div className="vista"><ModelView kind="map" night={night} season={season} size={960} className="w-full h-full"/></div>
    <div aria-hidden="true" className="branches">{[0,1,2,3,4,5,6,7].map(i=><i key={i}/>)}</div>
    <div className="mirror" data-close={close} onPointerDown={e=>{drag.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerMove={e=>{if(!flat&&drag.current!==null){rotate((e.clientX-drag.current)*.018);drag.current=e.clientX}}}
      onLostPointerCapture={()=>drag.current=null}>
      {flat?<AvatarPortrait avatar={a} close={close}/>:<Boundary fail={()=>light(true)}>
        <Suspense fallback={<div role="status" className="scene-loading">กำลังเตรียมชุด…</div>}><Preview cue={cue} avatar={a} close={close} angle={angle} fail={()=>light(true)}/></Suspense>
      </Boundary>}
    </div>
    <div className="mirror-tools">
      {!flat&&<button aria-label="หมุนซ้าย" onClick={()=>rotate(-Math.PI/4)}><RotateCcw/></button>}
      <button aria-label={close?'ดูเต็มตัว':'ซูมใบหน้า'} onClick={()=>zoom(!close)}>{close?<ZoomOut/>:<ZoomIn/>}</button>
      {!flat&&<button aria-label="หมุนขวา" onClick={()=>rotate(Math.PI/4)}><RotateCw/></button>}
    </div>
    <section className="closet">
      <h1><Sprout/>{mode==='new'?'สร้างชาวสวน':'ตู้เสื้อผ้า'}<Sprout/></h1>
      <nav>{(['skin','face',...keys,'extras'] as const).map(k=>{
        const Icon=k==='extras'?Sparkles:k==='skin'?UserRound:Smile;
        return <button key={k} aria-label={k==='extras'?'เครื่องประดับ':undefined} title={k==='extras'?'เครื่องประดับ':undefined} aria-pressed={k===part} onClick={()=>{
          tab(k);play(null);
          if(k==='extras'){turn(-.14);zoom(false)}
          else if(k==='face'){turn(0);zoom(true)}
          else if(face||k==='bottom'||k==='shoes'||k==='top')zoom(false);
        }}>{k==='skin'||k==='face'||k==='extras'?<Icon/>:<OutfitArt avatar={a} part={k} index={a.partIds[k]}/>}{labels[k]}</button>
      })}</nav>
      <div className="styles" key={part}>
        {accessories?<AccessoriesPanel items={a.accessories} change={items=>tryOn({...a,accessories:items},'smile')}/>:face?<FaceEditor value={a.faceIds} change={faceIds=>tryOn({...a,faceIds},'smile')}/>:<>
        {skin&&<div className="identity">
          <label htmlFor="farmer-name">ชื่อชาวสวน</label>
          <input id="farmer-name" ref={nameInput} type="text" autoComplete="off" spellCheck={false}
            maxLength={128} value={draftName} placeholder="ตั้งชื่อของคุณ" aria-invalid={invalid}
            aria-describedby="name-info" onChange={e=>rename(e.currentTarget.value)}
            onKeyDown={e=>{if(!e.nativeEvent.isComposing&&['Enter','Escape'].includes(e.key))e.currentTarget.blur()}}/>
          <small id="name-info">{invalid?(identity.length>nameLimit?'ไม่เกิน 16 ตัว':'ใส่ตัวอักษร'):identity.length+'/'+nameLimit}</small>
        </div>}
        <div className={skin?'pick bodies':'pick outfits'}><b>{skin?'เพศ':labels[part]}</b><div>
          {choices.map((label,i)=><button key={label} aria-pressed={selected===i}
            onClick={()=>{
              if(skin){
                tryOn({...starterFor(i?'girl':'boy',a.paletteIds.skin),faceIds:a.faceIds,accessories:a.accessories},'nod');
              }else{
                tryOn({...a,partIds:{...a.partIds,[part]:i}},
                  part==='top'||part==='bottom'?'spin':part==='shoes'?'step':'nod');
              }
            }}>
            {skin?<ModelView kind="portrait" avatar={starterFor(i?'girl':'boy',a.paletteIds.skin)} close className="outfit-art"/>:
              <OutfitArt avatar={a} part={part} index={i}/>}
            {label}{selected===i&&<Check size={17}/>}</button>)}
        </div></div>
        {part==='hat'&&selected===3?<p className="hat-note">เลือกหมวกเพื่อเปลี่ยนสี</p>:<div className="pick dye"><b>{skin?'สีผิว':'สี'}<small>{(skin?skinNames:names)[a.paletteIds[part]]}</small></b>
          <div className="paints">{palette.map((color,i)=>{
            const name=(skin?skinNames:names)[i];
            return <button key={color} title={name} aria-label={name} aria-pressed={a.paletteIds[part]===i}
              style={{backgroundColor:color}} onClick={()=>tryOn({...a,paletteIds:{...a.paletteIds,[part]:i}},'smile')}>
              {a.paletteIds[part]===i&&<Check size={18}/>}</button>
          })}</div></div>}
        </>}
      </div>
      <footer>
        {mode==='legacy'?<button onClick={()=>enter(starterFor(a.bodyId,a.paletteIds.skin))}>ชุดเริ่มต้น</button>:<button onClick={back}><ArrowLeft/>กลับ</button>}
        <button onClick={()=>{zoom(false);tryOn({...randomAvatar(a.bodyId),accessories:a.accessories},'spin')}}><Dices/>สุ่ม</button>
        <button onClick={()=>{play(null);if(mode==='edit')rename(initial.name??'');set(mode==='edit'?initial:starterFor(a.bodyId));turn(-.13);zoom(false)}}><RotateCcw/>คืนค่า</button>
        <button onClick={()=>enter(a)}><Sprout/>{invalid?'แก้ชื่อ':mode==='edit'?'บันทึก':'เข้าสวน'}</button>
      </footer>
    </section>
  </main>;
}
