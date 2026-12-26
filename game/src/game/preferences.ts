import {useSyncExternalStore} from 'react';

export const levels=['auto','low','medium','high'] as const;
export type Level=typeof levels[number];
type Options={reduceMotion:boolean;stick:"auto"|"on"|"off";swap:boolean;quality:Level;music:number;ambient:number;effects:number};
const key='luna-garden-options';
let options:Options={reduceMotion:false,stick:"auto",swap:false,quality:'auto',music:32,ambient:55,effects:80};
try{
  const saved=JSON.parse(localStorage.getItem(key)||'{}');
  if(saved.stick==='on'||saved.stick==='off')options.stick=saved.stick;
  options.reduceMotion=saved.reduceMotion===true;
  options.swap=saved.swap===true;
  if(levels.includes(saved.quality))options.quality=saved.quality;
  for(const k of ['music','ambient','effects'] as const){
    if(Number.isFinite(saved[k]))options[k]=Math.max(0,Math.min(100,saved[k]));
  }
}catch{/* Private browsing may disable storage. */}
const listeners=new Set<()=>void>();
export function subscribe(fn:()=>void){
  listeners.add(fn);
  return ()=>{listeners.delete(fn)};
}
export const preferences=()=>options;
export const usePreferences=()=>useSyncExternalStore(subscribe,preferences);
export function changeOptions(patch:Partial<Options>){
  options={...options,...patch};
  try{localStorage.setItem(key,JSON.stringify(options))}catch{/* session only */}
  listeners.forEach(fn=>fn());
}

const motionQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined;
function subscribeMotion(notify: () => void) {
  const unsubscribe = subscribe(notify);
  motionQuery?.addEventListener('change', notify);
  return () => {
    unsubscribe();
    motionQuery?.removeEventListener('change', notify);
  };
}
const reduced = () => options.reduceMotion || motionQuery?.matches === true;
export const useReducedMotion = () => useSyncExternalStore(subscribeMotion, reduced);
