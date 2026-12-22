import {Component,lazy,Suspense,useState,useRef,useEffect,type ReactNode} from 'react';
import {Sparkles,ArrowLeft,Check,Dices,RotateCcw,RotateCw,Smile,Sprout,UserRound,ZoomIn,ZoomOut} from 'lucide-react';
import {nameInfo,nameLimit,normalizeAvatar,faceKeys,faceStyles,irisColors,irisNames,type FaceIds,colors,keys,names,wardrobe,starterFor,randomAvatar,skinNames,tones,type Avatar,type Part} from '../game/avatar';
import {AccessoriesPanel,WornExtras} from './Accessories';
import {OutfitArt} from './OutfitArt';
import {duration,type Gesture,type Cue} from '../world/fittingMotion';
import {GAME_ASSETS} from '../game/assets';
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

function PortraitFace({face}:{face:FaceIds}){
  const rx=[5,6,6][face.eyes],ry=[7,8,5][face.eyes];
  return <>
    {[-1,1].map(side=><g key={side} transform={`translate(${90+side*19} 98)`}>
      <ellipse rx={rx} ry={ry} fill={irisColors[face.iris]} stroke="#402333" strokeWidth="1.5"/>
      <ellipse cy="-1" rx={rx*.58} ry={ry*.7} fill="#36212d"/>
      <circle cx="-2" cy="-3" r="1.8" fill="white"/>
      <path d={['M-5 -11Q0 -15 5 -11','M-5 -12h10','M-5 -10L5 -14'][face.brows]}
        transform={`scale(${side} 1)`} stroke="#5a342b" strokeWidth="2.2" strokeLinecap="round" fill="none"/>
      {face.cheeks!==3&&<ellipse cx={side*10} cy="10" rx="7" ry="4" fill={face.cheeks===1?'#fa6194':'#ff8861'} opacity=".73"/>}
      {face.cheeks===2&&[5,10,14].map(x=><circle key={x} cx={x*side} cy={x===10?8:11} r="1.1" fill="#934334"/>)}
    </g>)}
    {face.mouth===2?<ellipse cx="90" cy="113" rx="3" ry="4" fill="#923843"/>:
      <path d="M84 111q6 8 12 0" fill={face.mouth===1?'none':'#b3424b'} stroke="#82323a" strokeWidth="2" strokeLinecap="round"/>}
  </>;
}

export function PaperDoll({avatar:a,close=false}:{avatar:Avatar;close?:boolean}){
  const boy=a.bodyId==='boy';
  const p=a.paletteIds,s=a.partIds,h=colors[p.hair],b=colors[p.bottom];
  return <svg viewBox={close?'0 0 180 142':'0 0 180 235'} aria-label="ภาพตัวอย่างชาวสวน" height="100%" width="100%">
    <ellipse cx="90" cy="214" rx="81" ry="14" fill="#95bb58"/>
    <rect x="39" y="34" width="102" height={(boy?[74,68,84,78]:[100,68,114,87])[s.hair]} rx="45" fill={h}/>
    {[-1,1].map(i=><g key={i}>
      {!boy&&s.hair!==1&&<ellipse cx={90+i*46} cy="101" rx={s.hair===3?24:13} ry={s.hair===0?49:31} fill={h}/>}
      <rect x={78+i*15} y="164" width="24" height="42" rx="7" fill={s.bottom&&!(boy&&s.bottom===2)?tones[p.skin]:b}/>
      <rect x={76+i*16} y={s.shoes?196:187} width="28" height={s.shoes?18:27} rx="8" fill={colors[p.shoes]} stroke={s.shoes===2?'#ffc658':'none'} strokeWidth="4"/>
      {boy&&s.bottom===2&&<rect x={83+i*23} y="174" width="14" height="13" rx="2" fill={b} stroke="#463624"/>}
      {boy&&s.shoes!==2&&<path d={`M${80+i*16} 201h20`} stroke="#fff3cb" strokeWidth={s.shoes===1?5:2}/>}
    </g>)}
    <rect x="52" y="119" width="76" height="49" rx="20" fill={colors[p.top]}/>
    <path d={!boy&&s.bottom===2?'M64 157h52l15 30H49Z':'M61 158h58v22H61Z'} fill={b}/>
    {boy&&s.top===1&&<path d="M54 139h72M54 151h72" stroke="#fff2ce" strokeWidth="5"/>}
    {boy&&s.top===2&&<path d="M63 127l18 23 9-16 9 16 18-23" fill="ivory"/>}
    {(!boy||s.top!==2)&&s.top!==1&&<rect x="72" y="132" width="36" height={s.top===2?9:30} rx="5" fill={[b,'','#f76d68','#774830'][s.top]}/>}
    {boy&&s.top===0&&<rect x="75" y="145" width="30" height="11" fill="#a96935"/>}
    {!boy&&s.top===0&&<path d="M95 136a9 9 0 1 0 3 14a8 8 0 0 1-3-14" fill="#ffd671"/>}
    <rect x="43" y="49" width="94" height="84" rx="40" fill={tones[p.skin]}/>
    {boy?<path fill={h} d={['M38 82L30 51L56 59L60 30L80 50L105 27L118 49L146 45L139 86L104 68L77 83L64 73Z','M38 88Q35 25 98 33Q147 32 141 85L114 57Q89 86 38 88','M35 83Q34 23 90 25Q146 23 145 83Z','M38 81Q27 55 54 57Q58 29 84 45Q103 27 121 53Q150 50 143 83Q118 94 101 78Q84 93 69 77Q48 92 38 81'][s.hair]}/>:<path fill={h} d="M39 87Q28 25 88 30Q148 22 141 88L101 62Q80 82 39 87"/>}
    <PortraitFace face={a.faceIds}/>
    {boy&&s.hat!==3&&<g fill={colors[p.hat]}>
      <ellipse cx="90" cy="44" rx="55" ry={s.hat===2?42:35}/>
      <rect x={s.hat===1?22:32} y="49" width={s.hat===1?136:116} height={s.hat===2?21:12} rx="6"/>
      {s.hat===0&&<path d="M84 42Q73 22 99 23Q101 42 84 42" fill="#fff5ba"/>}
      {s.hat===1&&<path d="M35 48h110" stroke="#71452e" strokeWidth="9"/>}
    </g>}
    {!boy&&s.hat!==3&&<g fill={colors[p.hat]}><ellipse cx="90" cy="44" rx="56" ry={s.hat===1?23:37}/>
      <rect x={s.hat?36:12} y="52" width={s.hat?108:156} height="13" rx="6"/>
      {s.hat===2&&<circle cx="90" cy="10" r="10" fill="white"/>}</g>}
    <WornExtras items={a.accessories}/>
  </svg>;
}

type Props={mode:'new'|'legacy'|'edit';initial:Avatar;confirm:(a:Avatar)=>void;back:()=>void};
export function Wardrobe({mode,initial,confirm,back}:Props){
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
    play(flat||matchMedia('(prefers-reduced-motion: reduce)').matches?null:{gesture});
  }
  function enter(next:Avatar){
    if(timer.current!==undefined)return;
    if(invalid){
      tab('skin');
      requestAnimationFrame(()=>nameInput.current?.focus());
      return;
    }
    const saved=normalizeAvatar({...next,name:identity.name});
    if(flat||matchMedia('(prefers-reduced-motion: reduce)').matches){confirm(saved);return}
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
    <div className="vista" style={{backgroundImage:'url('+GAME_ASSETS.backdrop+')'}}/>
    <div aria-hidden="true" className="branches">{[0,1,2,3,4,5,6,7].map(i=><i key={i}/>)}</div>
    <div className="mirror" data-close={close} onPointerDown={e=>{drag.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerMove={e=>{if(!flat&&drag.current!==null){rotate((e.clientX-drag.current)*.018);drag.current=e.clientX}}}
      onLostPointerCapture={()=>drag.current=null}>
      {flat?<PaperDoll avatar={a} close={close}/>:<Boundary fail={()=>light(true)}>
        <Suspense fallback={<b>กำลังเตรียมชุด…</b>}><Preview cue={cue} avatar={a} close={close} angle={angle} fail={()=>light(true)}/></Suspense>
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
            {skin?<OutfitArt avatar={starterFor(i?'girl':'boy',a.paletteIds.skin)} part="hair" index={i?0:1}/>:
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
