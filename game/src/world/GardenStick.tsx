import { useEffect, useRef, type PointerEvent } from 'react';

import {usePreferences} from '../game/preferences';
import type {Target} from './gardenInteraction';
import './controls.css';

import {Direction} from './direction';
export {Direction};

export function GardenStick({input,focus,tray}:{input:Direction;focus?:Target;tray:boolean}){
  const {swap,stick}=usePreferences();
  const current=useRef(focus);
  current.current=focus;
  const knob=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    input.knob=knob.current;
    const key=(event:KeyboardEvent)=>{
      if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE'].includes(event.code))return;
      if(event.type==='keydown'){
        if(event.defaultPrevented || document.querySelector(
          '[aria-modal="true"],dialog[open],[role="dialog"],[role="alertdialog"],[data-wardrobe],[data-keyboard-overlay]'
        )){
          input.stop();
          return;
        }
        if(event.isComposing || event.ctrlKey || event.metaKey || event.altKey ||
          (event.target instanceof HTMLElement && (event.target.isContentEditable ||
            event.target.closest('input,textarea,select,[role="textbox"],[role="slider"],[role="menu"],[role="listbox"]'))))return;
        event.preventDefault();
        if(event.repeat || input.keys.has(event.code))return;
        input.keys.add(event.code);
        input.cancelTap();
        if(event.code==='KeyE'){
          input.use=current.current?.id;
          return;
        }
      }else input.keys.delete(event.code);
      if(input.pointer!==null)return;
      const held=(s:string,arrow:string)=>Number(input.keys.has('Key'+s)||input.keys.has('Arrow'+arrow));
      input.x=held('D','Right')-held('A','Left');
      input.z=held('S','Down')-held('W','Up');
    };
    const stop=()=>{input.stop();input.interrupt=true};
    window.addEventListener('keydown',key);
    window.addEventListener('keyup',key);
    window.addEventListener('blur',stop);
    window.addEventListener('resize',stop);
    window.addEventListener('orientationchange',stop);
    document.addEventListener('visibilitychange',stop);
    return ()=>{
      stop();
      input.knob=null;
      window.removeEventListener('keydown',key);
      window.removeEventListener('keyup',key);
      window.removeEventListener('blur',stop);
      window.removeEventListener('resize',stop);
      window.removeEventListener('orientationchange',stop);
      document.removeEventListener('visibilitychange',stop);
    };
  },[input]);
  function steer(e:PointerEvent<HTMLDivElement>){
    if(input.pointer!==e.pointerId)return;
    const rect=e.currentTarget.getBoundingClientRect();
    const x=e.clientX-rect.left-rect.width/2,z=e.clientY-rect.top-rect.height/2;
    const r=Math.hypot(x,z),limit=56;
    const speed=Math.min(1,Math.max(0,(r/limit-.15)/.85));
    input.x=speed*x/(r||1);
    input.z=speed*z/(r||1);
    if(knob.current)knob.current.style.transform='translate('+input.x*rect.width*.3+'px,'+input.z*rect.width*.3+'px)';
  }
  function end(e:PointerEvent<HTMLDivElement>){
    if(input.pointer!==e.pointerId)return;
    input.pointer=null;
    input.x=input.z=0;
    if(input.knob)input.knob.style.transform='';
    if(e.type!=='pointerup')input.stop();
  }
  return <div className={'walk-controls'+(swap?' swap':'')} data-mode={stick} data-tray={tray}>
    <button className="garden-use" data-action={focus?.id} disabled={!focus}
      onPointerDown={e=>{
        // Secondary touches do not synthesize click while another finger steers.
        if(e.button===0)input.use=current.current?.id;
      }}
      onClick={e=>{if(e.detail===0)input.use=current.current?.id}}>
      <span><kbd>E</kbd> {focus?.verb??'เข้าใกล้'}</span>
      {focus && <small>{focus.name}</small>}
    </button>
    <div role="group" aria-label="ก้านบังคับเดิน" data-stick=""
      className="place-items-center rounded-full border-2 border-[#fff7ddde] bg-[#48372655] shadow-lg touch-none select-none"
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
  </div></div>;
}
