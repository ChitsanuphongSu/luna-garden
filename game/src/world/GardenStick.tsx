import { useEffect, useRef, type PointerEvent } from 'react';

export class Direction {
  x=0;
  z=0;
  keys=new Set<string>();
  pointer:number|null=null;
  knob:HTMLSpanElement|null=null;
  stop(){
    this.keys.clear();
    this.pointer=null;
    this.x=this.z=0;
    if(this.knob)this.knob.style.transform='';
  }
}

export function GardenStick({input}:{input:Direction}){
  const knob=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    input.knob=knob.current;
    const key=(event:KeyboardEvent)=>{
      if(!['KeyW','KeyA','KeyS','KeyD'].includes(event.code))return;
      if(event.type==='keydown'){
        if(event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
          (event.target instanceof HTMLElement && (event.target.isContentEditable ||
            event.target.matches('input,textarea,select'))))return;
        input.keys.add(event.code);
      }else input.keys.delete(event.code);
      if(input.pointer!==null)return;
      const held=(s:string)=>Number(input.keys.has('Key'+s));
      input.x=held('D')-held('A');
      input.z=held('S')-held('W');
    };
    const stop=()=>input.stop();
    window.addEventListener('keydown',key);
    window.addEventListener('keyup',key);
    window.addEventListener('blur',stop);
    window.addEventListener('resize',stop);
    document.addEventListener('visibilitychange',stop);
    return ()=>{
      stop();
      input.knob=null;
      window.removeEventListener('keydown',key);
      window.removeEventListener('keyup',key);
      window.removeEventListener('blur',stop);
      window.removeEventListener('resize',stop);
      document.removeEventListener('visibilitychange',stop);
    };
  },[input]);
  function steer(e:PointerEvent<HTMLDivElement>){
    if(input.pointer!==e.pointerId)return;
    const rect=e.currentTarget.getBoundingClientRect();
    const x=e.clientX-rect.left-rect.width/2,z=e.clientY-rect.top-rect.height/2;
    const r=Math.hypot(x,z),limit=rect.width*.31;
    const speed=Math.min(1,Math.max(0,(r/limit-.12)/.88));
    input.x=speed*x/(r||1);
    input.z=speed*z/(r||1);
    if(knob.current)knob.current.style.transform='translate('+input.x*limit+'px,'+input.z*limit+'px)';
  }
  function end(e:PointerEvent<HTMLDivElement>){
    if(input.pointer===e.pointerId)input.stop();
  }
  return <div role="group" aria-label="ก้านบังคับเดิน" data-stick=""
    className="absolute z-20 left-3 bottom-[94px] [@media(max-width:379px)]:bottom-[140px] hidden [@media(any-pointer:coarse)]:grid [@media(max-width:767px)]:grid place-items-center rounded-full border-2 border-[#fff7ddde] bg-[#48372655] shadow-lg touch-none select-none"
    style={{width:'clamp(76px,14vmin,118px)',aspectRatio:'1'}}
    onPointerDown={e=>{
      if(input.pointer!==null)return;
      input.stop();
      input.pointer=e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      steer(e);
    }} onPointerMove={steer} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
    onContextMenu={e=>e.preventDefault()}>
    {[0,90,180,270].map(a=><span key={a} className="absolute inset-0 text-center text-[#fff5ce] text-xs" style={{transform:'rotate('+a+'deg)'}}>▲</span>)}
    <span ref={knob} className="grid place-items-center rounded-full bg-[#fff2cf] border-2 border-white shadow-md w-[43%] aspect-square text-[#967044] text-lg">✦</span>
  </div>;
}
