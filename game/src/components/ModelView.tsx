import {useEffect,useRef} from 'react';
import type {Subject} from '../world/miniatures';

type Props=Subject & {angle?:number;size?:number;className?:string;label?:string};
// One shared renderer. Only visible cards request a frame, including inside scrollable sheets.
export function ModelView({size=96,className,label,...subject}:Props){
  const ref=useRef<HTMLCanvasElement>(null);
  const key=JSON.stringify(subject);
  useEffect(()=>{
    const el=ref.current!;
    delete el.dataset.ready;
    let active=true;
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return;
      observer.disconnect();
      import('../world/miniatures').then(({paint})=>{
        if(active)paint(el,key,()=>active);
      }).catch(()=>{if(active)el.dataset.ready='error'});
    },{rootMargin:'64px'});
    observer.observe(el);
    return ()=>{active=false;observer.disconnect()};
  },[key,size]);
  return <canvas ref={ref} data-model={subject.kind} width={size} height={subject.kind==='map'?Math.round(size*2/3):size}
    className={className} style={{objectFit:'contain'}}
    role={label?'img':undefined} aria-label={label} aria-hidden={!label}/>;
}

export function Token({icon,size=26}:{icon:string;size?:number}){
  const common={className:'inline-block align-middle mx-auto',size};
  switch(icon){
    case '🪙':return <ModelView {...common} kind="motif" id="coin"/>;
    case '💌':return <ModelView {...common} kind="motif" id="letter"/>;
    case '🎁':return <ModelView {...common} kind="motif" id="gift"/>;
    case '🌱':return <ModelView {...common} kind="crop" id="carrot" stage={1}/>;
    case '🪴':case '🌸':return <ModelView {...common} kind="motif" id="petals"/>;
    case '⛵':return <ModelView {...common} kind="motif" id="boat"/>;
    case '🧣':return <ModelView {...common} kind="charm" items={{scarf:{style:1,color:5}}}/>;
    case '🌙':return <ModelView {...common} kind="motif" id="moon"/>;
    case '🏡':return <ModelView {...common} kind="cottage"/>;
    case '🐾':return <ModelView {...common} kind="pet" id="mochi"/>;
    case '🎂':case '🥧':return <ModelView {...common} kind="food" id="cake"/>;
    case '🍞':return <ModelView {...common} kind="food" id="bread"/>;
    case '🧺':return <ModelView {...common} kind="food" id="stall"/>;
    case '🌾':return <ModelView {...common} kind="crop" id="corn"/>;
    case '🔥':return <ModelView {...common} kind="motif" id="lanterns"/>;
    default:return <ModelView {...common} kind="motif" id="stars"/>;
  }
}
