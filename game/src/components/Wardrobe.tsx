import {Component,lazy,Suspense,useState,useRef,useEffect,type ReactNode} from 'react';
import {ArrowLeft,Check,Dices,Footprints,HatGlasses,PersonStanding,RotateCcw,RotateCw,Scissors,Shirt,Sprout,UserRound,ZoomIn,ZoomOut} from 'lucide-react';
import {colors,keys,names,wardrobe,starterFor,randomAvatar,skinNames,tones,type Avatar,type Part} from '../game/avatar';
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
const labels={skin:'ร่างกาย',hair:'ทรงผม',hat:'หมวก',top:'เสื้อ',bottom:'ท่อนล่าง',shoes:'รองเท้า'};
const icons=[UserRound,Scissors,HatGlasses,Shirt,PersonStanding,Footprints];

class Boundary extends Component<{children:ReactNode;fail:()=>void}>{
  state={error:false};
  static getDerivedStateFromError(){return {error:true}}
  componentDidCatch(){this.props.fail()}
  render(){return this.state.error?null:this.props.children}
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
    {[-1,1].map(i=><g key={i}><ellipse cx={90+i*19} cy="98" rx="5" ry="8" fill="#452032"/>
      <ellipse cx={90+i*30} cy="109" rx="7" ry="4" fill="#ff827b"/>
      {a.bodyId==='boy'&&<path d={`M${83+i*19} 86h14`} stroke="#532a23" strokeWidth="3"/>}</g>)}
    <path d="M82 111q8 12 16 0" fill="#952e36"/>
    {boy&&s.hat!==3&&<g fill={colors[p.hat]}>
      <ellipse cx="90" cy="44" rx="55" ry={s.hat===2?42:35}/>
      <rect x={s.hat===1?22:32} y="49" width={s.hat===1?136:116} height={s.hat===2?21:12} rx="6"/>
      {s.hat===0&&<path d="M84 42Q73 22 99 23Q101 42 84 42" fill="#fff5ba"/>}
      {s.hat===1&&<path d="M35 48h110" stroke="#71452e" strokeWidth="9"/>}
    </g>}
    {!boy&&s.hat!==3&&<g fill={colors[p.hat]}><ellipse cx="90" cy="44" rx="56" ry={s.hat===1?23:37}/>
      <rect x={s.hat?36:12} y="52" width={s.hat?108:156} height="13" rx="6"/>
      {s.hat===2&&<circle cx="90" cy="10" r="10" fill="white"/>}</g>}
  </svg>;
}

type Props={mode:'new'|'legacy'|'edit';initial:Avatar;confirm:(a:Avatar)=>void;back:()=>void};
export function Wardrobe({mode,initial,confirm,back}:Props){
  const [a,set]=useState(initial),[part,tab]=useState<Part|'skin'>('skin');
  const [angle,turn]=useState(-.13),[close,zoom]=useState(false),[flat,light]=useState(needsIllustration);
  const drag=useRef<number|null>(null);
  const skin=part==='skin',palette=skin?tones:colors;
  const choices=skin?['ชาย','หญิง']:wardrobe[a.bodyId][part];
  const selected=skin?Number(a.bodyId==='girl'):a.partIds[part];
  const rotate=(delta:number)=>turn(v=>v+delta);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(!flat&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))rotate(e.key==='ArrowLeft'?-.4:.4);
      if(e.key==='Escape'&&mode!=='legacy')back();
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[back,mode,flat]);
  return <main className="dressing">
    <div className="vista" style={{backgroundImage:'url('+GAME_ASSETS.backdrop+')'}}/>
    <div className="mirror" onPointerDown={e=>{drag.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerMove={e=>{if(!flat&&drag.current!==null){rotate((e.clientX-drag.current)*.018);drag.current=e.clientX}}}
      onLostPointerCapture={()=>drag.current=null}>
      {flat?<PaperDoll avatar={a} close={close}/>:<Boundary fail={()=>light(true)}>
        <Suspense fallback={<b>กำลังเตรียมชุด…</b>}><Preview avatar={a} close={close} angle={angle} fail={()=>light(true)}/></Suspense>
      </Boundary>}
    </div>
    <div className="mirror-tools">
      {!flat&&<button aria-label="หมุนซ้าย" onClick={()=>rotate(-Math.PI/4)}><RotateCcw/></button>}
      <button aria-label={close?'ดูเต็มตัว':'ซูมใบหน้า'} onClick={()=>zoom(!close)}>{close?<ZoomOut/>:<ZoomIn/>}</button>
      {!flat&&<button aria-label="หมุนขวา" onClick={()=>rotate(Math.PI/4)}><RotateCw/></button>}
    </div>
    <section className="closet">
      <h1><Sprout/>{mode==='new'?'สร้างชาวสวน':'ตู้เสื้อผ้า'}<Sprout/></h1>
      <nav>{(['skin',...keys] as const).map((k,i)=>{
        const Icon=icons[i];
        return <button key={k} aria-pressed={k===part} onClick={()=>tab(k)}><Icon/>{labels[k]}</button>
      })}</nav>
      <div className="styles">
        <div className="pick"><b>{skin?'เพศ':labels[part]}</b><div>
          {choices.map((label,i)=><button key={label} aria-pressed={selected===i}
            onClick={()=>{
              if(skin){
                set(starterFor(i?'girl':'boy',a.paletteIds.skin));
              }else{
                set({...a,partIds:{...a.partIds,[part]:i}});
              }
            }}>
            {label}{selected===i&&<Check size={17}/>}</button>)}
        </div></div>
        {part==='hat'&&selected===3?<p>เลือกหมวกเพื่อเปลี่ยนสี</p>:<div className="pick"><b>{skin?'สีผิว':'สี'}</b>
          <div className="paints">{palette.map((color,i)=>{
            const name=(skin?skinNames:names)[i];
            return <button key={color} title={name} aria-label={name} aria-pressed={a.paletteIds[part]===i}
              style={{backgroundColor:color}} onClick={()=>set({...a,paletteIds:{...a.paletteIds,[part]:i}})}>
              {a.paletteIds[part]===i&&<Check size={18}/>}</button>
          })}</div></div>}
      </div>
      <footer>
        {mode==='legacy'?<button onClick={()=>confirm(starterFor(a.bodyId,a.paletteIds.skin))}>ชุดเริ่มต้น</button>:<button onClick={back}><ArrowLeft/>กลับ</button>}
        <button onClick={()=>{set(randomAvatar(a.bodyId))}}><Dices/>สุ่ม</button>
        <button onClick={()=>{set(mode==='edit'?initial:starterFor(a.bodyId));turn(-.13);zoom(false)}}><RotateCcw/>คืนค่า</button>
        <button onClick={()=>confirm(a)}><Sprout/>{mode==='edit'?'บันทึก':'เข้าสวน'}</button>
      </footer>
    </section>
  </main>;
}
