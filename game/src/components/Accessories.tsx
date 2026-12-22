import {useState} from 'react';
import {Check} from 'lucide-react';
import {slots,extras,colors,names,type Accessories,type Slot} from '../game/avatar';

function Charm({slot,color,style}:{slot:Slot;color:string;style:number}){
  const second=style===2;
  return <svg aria-hidden="true" viewBox="0 0 80 64" className="outfit-art" stroke="#604028" strokeOpacity=".55" fill={color} strokeWidth="1.6" strokeLinejoin="round">
    {slot==='glasses'&&<>
      <path d="M6 31L13 15h7M74 31L67 15h-7M32 30q8-8 16 0" fill="none" stroke={color} strokeOpacity="1" strokeWidth="4"/>
      {[21,59].map(x=><g key={x}>
        <ellipse cx={x} cy="35" rx="16" ry={second?11:16} fill="#d7f0ff" fillOpacity=".65" stroke="#573520" strokeWidth="5"/>
        <ellipse cx={x} cy="35" rx="16" ry={second?11:16} fill="none" stroke={color} strokeOpacity="1" strokeWidth="3.5"/>
        <path d={`M${x-9} 34l6-6`} stroke="white" strokeOpacity="1" strokeWidth="3"/>
      </g>)}
    </>}
    {slot==='clip'&&<g transform="rotate(-16 40 32)">
      <rect x="9" y="27" width="62" height="10" rx="5" fill="#efb14f"/>
      {second?<path d="M32 32Q4 4 7 33T32 35Q61 63 59 31T32 32Z"/>:
        [0,60,120,180,240,300].map(r=><ellipse key={r} cx="32" cy="19" rx="8" ry="12" transform={`rotate(${r} 32 32)`}/>)}
      <circle cx="32" cy="32" r="8" fill="#ffc03c"/>
    </g>}
    {slot==='scarf'&&<>
      <path d="M40 22l8 37 16-4-11-34M33 24l-9 27 16 4 7-30"/>
      <rect x="11" y="8" width="57" height="24" rx="11"/>
      <path d="M14 20Q37 32 66 19" fill="none" stroke={second?'#fff3d8':'#613f2b'} strokeWidth={second?5:2}/>
      {second&&<path d="M45 46l16-4M47 52l16-4" stroke="white" strokeWidth="3"/>}
    </>}
    {slot==='bag'&&<>
      <path d="M17 32Q16 -16 61 23" fill="none" stroke="#764725" strokeWidth="5"/>
      <rect x="12" y="18" width="56" height="41" rx={second?19:8}/>
      <path d="M12 24Q40 59 68 24L65 18H15Z"/>
      {second?<path d="M43 25a10 10 0 1 0 7 14q-15 0-7-14" fill="#ffe490"/>:<rect x="35" y="32" width="10" height="13" rx="2" fill="#ffca52"/>}
    </>}
  </svg>;
}

export function WornExtras({items}:{items?:Accessories}){
  if(!items)return null;
  const position={glasses:'translate(50 63)',clip:'translate(97 52) scale(.49)',scarf:'translate(54 120) scale(.88)',bag:'translate(101 144) scale(.65)'};
  return <>{items.bag&&<path d="M59 132L122 169" stroke="#744124" strokeWidth="5"/>}
    {slots.map(k=>{
      const item=items[k];
      return item?<g key={k} transform={position[k]}><svg width="80" height="64"><Charm slot={k} color={colors[item.color]} style={item.style}/></svg></g>:null;
    })}
  </>;
}

export function AccessoriesPanel({items={},change}:{items?:Accessories;change:(items:Accessories)=>void}){
  const [slot,select]=useState<Slot>('glasses');
  const active=items[slot],info=extras[slot];
  function apply(style:0|1|2,color=active?.color??info.color){
    const next={...items};
    if(style)next[slot]={style,color};
    else delete next[slot];
    change(next);
  }
  return <div className="jewels">
    <div className="pick outfits"><div>{slots.map(k=>
      <button key={k} aria-description={items[k]?'สวมอยู่':'ยังไม่ได้สวม'} aria-pressed={k===slot} onClick={()=>select(k)}>
        <Charm slot={k} color={colors[items[k]?.color??extras[k].color]} style={items[k]?.style??1}/>
        {extras[k].label}{items[k]&&<Check size={16}/>}
      </button>)}</div></div>
    <div className="pick cuts"><div>
      <button aria-pressed={!active} onClick={()=>apply(0)}>ไม่ใส่</button>
      {([1,2] as const).map(style=><button key={style} aria-pressed={active?.style===style} onClick={()=>apply(style)}>
        <Charm slot={slot} color={colors[active?.color??info.color]} style={style}/>{info.styles[style-1]}
      </button>)}
    </div></div>
    {active?<div className="pick dye"><b>สี<small>{names[active.color]}</small></b>
      <div className="paints">{colors.map((color,i)=><button key={color} aria-label={names[i]} title={names[i]}
        style={{backgroundColor:color}} aria-pressed={active.color===i} onClick={()=>apply(active.style,i)}>
        {active.color===i&&<Check size={16}/>}</button>)}</div></div>:
      <p className="hat-note">เลือกแบบเพื่อสวมและเปลี่ยนสี</p>}
  </div>;
}
