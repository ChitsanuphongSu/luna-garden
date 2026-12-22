import {DECORATIONS,GAME_ECONOMY} from './data';
import type {GameState} from './types';

export type Placement={instanceId:string;decorId:string;areaId:'garden';gridX:number;gridZ:number;rotation:number;footprint:[number,number]};
export const decorById=new Map(DECORATIONS.map(d=>[d.id,d]));
export const anchors=[[9,2],[9,3],[9,4],[2,7],[4,7],[6,7]];
export const key=(x:number,z:number)=>z*10+x;
export const plot=(x:number,z:number)=>x>=2&&x<=7&&z>=2&&z<=5;
export function position(id:string,gridX:number,gridZ:number,rotation=0):Placement{
 const width=decorById.get(id)?.width??1;
 return {decorId:id,instanceId:'garden-'+id,areaId:'garden',gridX,gridZ,rotation,
   footprint:rotation%180?[1,width]:[width,1]};
}
export function squares(p:Placement){
 const cells:number[]=[];
 for(let x=0;x<p.footprint[0];x++)for(let z=0;z<p.footprint[1];z++)cells.push(key(p.gridX+x,p.gridZ+z));
 return cells;
}
// One aisle cell clears the gardener's 0.42-tile diameter. The beds retain internal walking lanes.
export function invalid(list:Placement[],owned:string[]){
 const occupied=new Set<number>(),used=new Set<string>();
 for(const p of list){
   if(!p||!decorById.has(p.decorId)||!owned.includes(p.decorId))return 'ยังไม่มีของชิ้นนี้';
   if(used.has(p.decorId))return 'ชิ้นนี้วางแล้ว';
   used.add(p.decorId);
   const {gridX:x,gridZ:z,rotation:r}=p;
   const expected=position(p.decorId,x,z,r);
   if(![0,90,180,270].includes(r)||p.areaId!=='garden'||p.instanceId!==expected.instanceId||
     !Array.isArray(p.footprint)||p.footprint.length!==2||p.footprint.some((v,i)=>v!==expected.footprint[i]))return 'รูปแบบการวางไม่ถูกต้อง';
   if(!Number.isInteger(x)||!Number.isInteger(z)||x<0||z<0||x+p.footprint[0]>10||z+p.footprint[1]>8)return 'เลยขอบสวน';
   for(const n of squares(p)){
     if(n<20)return 'เว้นประตูและทางเดินหน้าบ้าน';
     if(n===41)return 'เว้นจุดเริ่มเดิน';
     if(plot(n%10,Math.floor(n/10)))return 'ทับพื้นที่ปลูกผัก';
     if(occupied.has(n))return 'ทับของตกแต่งอีกชิ้น';
     occupied.add(n);
   }
 }
 const queue=[13],seen=new Set(queue);
 for(const n of queue){
   for(const k of [n-10,n+10,n-1,n+1]){
     const x=k%10,z=Math.floor(k/10);
     if(x<1||x>8||z<1||z>6||plot(x,z)||seen.has(k)||occupied.has(k))continue;
     seen.add(k);queue.push(k);
   }
 }
 if(!seen.has(41)||![62,63,64,65,66,67].some(k=>seen.has(k))||![28,38,48,58].some(k=>seen.has(k)))
   return 'ปิดทางจากจุดเกิดหรือทางอ้อมไปแปลงผัก';
 return '';
}
export function repair(raw:unknown,slots:Record<string,string>,owned:string[]){
 const input=Array.isArray(raw)?raw:Object.entries(slots).flatMap(([slot,id])=>{
   const a=anchors[Number(slot.slice(5))];
   return a?[position(id,a[0],a[1])]:[];
 });
 const list:Placement[]=[];
 for(const p of input)if(!invalid([...list,p],owned))list.push(position(p.decorId,p.gridX,p.gridZ,p.rotation));
 return {list,removed:input.length-list.length};
}
export function legacySlots(list:Placement[]){
 const slots:Record<string,string>={};
 for(const p of list){
   const i=anchors.findIndex(([x,z])=>x===p.gridX&&z===p.gridZ);
   if(i>=0)slots['slot_'+i]=p.decorId;
 }
 return slots;
}
export function commitLayout(s:GameState,list:Placement[]):GameState{
 if(invalid(list,s.ownedDecors))return s;
 const placedDecors=list.map(p=>p.decorId);
 const change=Number(placedDecors.includes('flower_bed'))-Number(s.placedDecors.includes('flower_bed'));
 const maxEnergy=Math.max(10,s.maxEnergy+change*GAME_ECONOMY.flowerBedMaxEnergy);
 return {...s,placements:list,placedDecors,decorSlots:legacySlots(list),maxEnergy,
   energy:Math.min(s.energy,maxEnergy),layoutNotice:undefined,activeModal:'NONE'};
}
