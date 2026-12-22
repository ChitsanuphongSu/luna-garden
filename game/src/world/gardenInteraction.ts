import type {GameState} from '../game/types';
import {getEffectiveGrowDays} from '../game/engine';
import {CROP_MAP} from '../game/data';
import {clearLine,distance,type Point} from './gardenCollision';
import {residents} from '../game/residents';

export type Friend='may'|'ruang';
export type Pet='mochi'|'pangpond'|'marmalade';
export type Target=Point & {name:string;verb:string;id:Pet|Friend|'shop'|number};
export const people:Friend[]=['may','ruang'];
export function visitors(mobile:boolean):Target[]{
  const x=mobile?1.87:2.4;
  return [
    {id:'shop',name:'ร้านค้า',verb:'เข้า',x,z:-1.26},
    ...people.map((id,i)=>({id,name:residents[id][0],verb:'ทัก',x:x+(i?1:-1)*.94,z:-1.14})),
  ];
}
const verbs={HOE:'พรวน',WATER:'รดน้ำ',SEED:'ปลูก',FERTILIZER:'ใส่ปุ๋ย',HARVEST:'เก็บ',DECOR:'ตกแต่ง'};
export function bedsInReach(state:GameState):Target[]{
  return state.plots.filter(p=>p.zone===1).map(p=>{
    const crop=p.cropId && CROP_MAP[p.cropId];
    const mature=crop && p.growthDays>=getEffectiveGrowDays(p,crop);
    return {id:p.index,name:crop?crop.nameTh:'แปลง '+(p.index+1),x:p.col,z:p.row,
      verb:mature && state.activeTool!=='DECOR'?'เก็บ':verbs[state.activeTool]};
  });
}
export function reachable(pos:Point,t:Target){
  return distance(pos,t)<=1.4 && clearLine(pos,t);
}
export function choose(pos:Point,yaw:number,targets:Target[],pin?:Target['id']){
  let best:Target|undefined,score=-Infinity;
  for(const t of targets){
    if(!reachable(pos,t))continue;
    if(t.id===pin)return t;
    const d=distance(pos,t);
    const facing=((t.x-pos.x)*Math.sin(yaw)+(t.z-pos.z)*Math.cos(yaw))/(d||1);
    // Keep the trailing pet available without stealing focus from work ahead.
    const rank=facing*1.13-d+(typeof t.id==='number'?.14:t.id==='mochi'?-.56:0);
    if(rank>score || (rank===score && String(t.id)<String(best?.id))){
      score=rank;best=t;
    }
  }
  return best;
}
