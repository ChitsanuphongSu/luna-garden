import {ModelView} from './ModelView';
import {useState} from 'react';
import {Check} from 'lucide-react';
import {slots,extras,colors,names,type Accessories,type Slot} from '../game/avatar';

function Charm({slot,color,style}:{slot:Slot;color:string;style:number}){
  return <ModelView kind="charm" className="outfit-art" items={{[slot]:{color:colors.indexOf(color),style}}}/>;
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
