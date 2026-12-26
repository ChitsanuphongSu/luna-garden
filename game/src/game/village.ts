import { unreserved } from './lessons';
import type {GameState,TimePhase,CustomerOrder} from './types';
import {residents} from './residents';
export type Villager=keyof typeof residents;
export const ids=Object.keys(residents) as Villager[];
export type Point={x:number;z:number};
export const dist=(p:Point,q:Point)=>Math.hypot(p.x-q.x,p.z-q.z);
export const places={
  garden:['สวนผัก',-6,1,'#77a844'],
  home:['บ้านของฉัน',-8,-5,'#eb644b'],
  glass:['เรือนผสมพันธุ์',-2.5,-6,'#75ad9f'],
  shop:['ร้านลูน่า',5.5,-4,'#dc5243'],
  hall:['ศาลาภารกิจ',-6,7,'#477f68'],
  library:['ห้องสมุด',6.5,7,'#946dc5'],
  may:['บ้านเมย์',-13.5,-7,'#6492cc'],
  ruang:['บ้านรวง',-14,0,'#ffae37'],
  rose:['บ้านโรส',-13.5,6.5,'#e35878'],
  muang:['บ้านม่วง',-5,-10.5,'#b685ca'],
  ton:['บ้านต้น',6,-10.5,'#429498'],
  saithan:['บ้านสายธาร',15,-4.5,'#3e9286'],
  win:['โรงสีของวิน',15.5,6,'#f8a640'],
} as const;
export type Door=keyof typeof places;
export type Location='plaza'|'creek'|'kitchen'|Door;
export const doors=(Object.keys(places) as Door[]).map(id=>{
  const [name,x,z,color]=places[id];
  return {id,name,x,z,color,from:'plaza' as const,to:id,spawn:'entrance',facing:Math.PI,open:true};
});
export const bridges=[-7,0,8];
export const center={x:0,z:3};
export function spawn(location:Location,entry:string){
  if(location==='creek'&&entry==='kitchen')return {x:-2,z:-.75,yaw:0};
  if(location==='creek')return {x:-3,z:3.5,yaw:2.3};
  if(location==='plaza'&&entry==='stall')return {x:1,z:10.75,yaw:2.4};
  if(location==='plaza'&&entry==='creek')return {x:11.5,z:8,yaw:-Math.PI/2};
  if(location!=='plaza')return {x:0,z:2.25,yaw:Math.PI};
  const door=doors.find(d=>d.id===entry);
  return door?{x:door.x,z:door.z+.65,yaw:0}:{...center,yaw:Math.PI};
}
export function visitedDoors(raw:unknown,location:unknown){
  return doors.filter(d=>d.id==='garden'||d.id===location||(Array.isArray(raw)&&raw.includes(d.id))).map(d=>d.id);
}
export function restoreLocation(location:unknown,entry:unknown){
  const locationId:Location=location===undefined?'garden':location==='creek'||location==='kitchen'?location:typeof location==='string' && Object.hasOwn(places,location)?location as Door:'plaza';
  const spawnId=locationId==='creek'&&entry==='kitchen'?'kitchen':locationId==='plaza' && (entry==='creek'||entry==='stall'||doors.some(d=>d.id===entry))?String(entry):'entrance';
  return {locationId,spawnId};
}
export type Terrain=boolean|'creek';
export function walkable({x,z}:Point,room:Terrain=false){
  if(room==='creek'){
    if(x< -5.5)return x>=-8.5&&Math.abs(z-3.5)<=.85;
    return x<=6.5&&z<=6.5&&z>=-4.5&&!(Math.abs(x+2)<2.35&&z< -1.65)
      && Math.hypot(x+.85,z+.82)>.62&&Math.hypot(x+4.83,z+1.31)>.71
      &&Math.hypot(x-5.65,z+2.37)>.73&&Math.hypot(x-4.59,z+3.23)>.73;
  }
  if(room)return Math.abs(x)<=3.55 && z>=-1.3 && z<=3.05;
  if(Math.abs(x)>17.5 || z< -11.5 || z>11.5 || Math.hypot(x,z)<1.8)return false;
  if(Math.abs(x-2.5)<1.4&&Math.abs(z-8.55)<.8)return false;
  if(x>10 && x<12.6 && !bridges.some(b=>Math.abs(z-b)<=.83))return false;
  return !doors.some(d=>Math.abs(x-d.x)<(d.id==='garden'?1.75:1.94) &&
    z<d.z-.24 && z>d.z-3.65);
}
// Half-unit waypoints are shared by tap-to-walk and the villagers' schedules.
export function route(from:Point,to:Point,room:Terrain=false){
  const snap=(p:Point)=>({x:Math.round(p.x*2)/2,z:Math.round(p.z*2)/2});
  const queue=[snap(from)],parent=[-1],seen=new Set<number>();
  for(let i=0;i<queue.length;i++){
    const p=queue[i];
    if(dist(p,to)<.4){
      const result:Point[]=[];
      for(let j=i;j>0;j=parent[j])result.push(queue[j]);
      return result.reverse();
    }
    for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
      const q={x:p.x+dx,z:p.z+dz},key=q.x*200+q.z*2;
      if(seen.has(key)||!walkable(q,room))continue;
      seen.add(key);queue.push(q);parent.push(i);
    }
  }
  return [];
}
export const favorites:Record<Villager,string>={may:'strawberry',ruang:'corn',rose:'winter_berry',muang:'pumpkin',ton:'carrot',saithan:'snow_turnip',win:'sweet_potato',shopkeeper:'radish'};
export const levels=[0,10,25,45,70,100];
export const ranks=['คนแปลกหน้า','คนรู้จัก','เพื่อนบ้าน','เพื่อนสนิท','คนสำคัญ','ครอบครัวแห่งลูน่า'];
export const benefits=['ทักทาย','บทสนทนาใหม่','งานส่วนตัว','ส่วนลดและของขวัญ','สูตรและสินค้าหายาก','ของแต่งและเรื่องเฉพาะคน'];
export const hearts=(score:number)=>levels.filter(v=>score>=v).length-1;
export type Bond={score:number;talk:number;gift:number;orders:string[];claims:string[]};
export type Bonds=Record<Villager,Bond>;
export function bonds(raw:unknown={}):Bonds{
  const value=raw as Partial<Bonds>|null;
  const number=(n:unknown)=>typeof n==='number' && Number.isSafeInteger(n) && n>0?n:0;
  const strings=(a:unknown)=>Array.isArray(a)?[...new Set(a.filter(v=>typeof v==='string'))]:[];
  return Object.fromEntries(ids.map(id=>{
    const b=value?.[id];
    return [id,{score:Math.min(100,number(b?.score)),talk:number(b?.talk),gift:number(b?.gift),orders:strings(b?.orders),claims:strings(b?.claims)}];
  })) as Bonds;
}
export function patron(order:CustomerOrder){
  let hash=0;
  for(const ch of order.id)hash=(hash*31+ch.charCodeAt(0))>>>0;
  return ids[hash%ids.length];
}
export function credit(all:Bonds,order:CustomerOrder){
  const id=patron(order),b=all[id];
  if(b.orders.includes(order.id))return all;
  return {...all,[id]:{...b,score:Math.min(100,b.score+5),orders:[...b.orders,order.id]}};
}
export type Gift={crop:string;quality:'normal'|'golden'};
export function socialize(state:GameState,id:Villager,gift?:Gift):GameState{
  const b=state.bonds[id],key=gift?'gift':'talk';
  if(b[key]>=state.day)return state;
  let harvested=state.harvested;
  if(gift){
    const {crop,quality}=gift,stock=harvested[crop];
    if(!stock || !(stock[quality]>0) || unreserved(state,crop)<1)return state;
    harvested={...harvested,[crop]:{...stock,[quality]:stock[quality]-1}};
  }
  const points=gift?favorites[id]===gift.crop?4:2:1;
  return {...state,harvested,bonds:{...state.bonds,[id]:{...b,[key]:state.day,score:Math.min(100,b.score+points)}}};
}
export function gathering(s:GameState){
  if(s.dayOfSeason===3||s.dayOfSeason===6)return 'birthday';
  if(s.dayOfSeason===7)return 'festival';
  if(s.weather==='STARFALL'&&s.timePhase==='NIGHT')return 'stars';
}
export function schedule(id:Villager,time:TimePhase,party=false){
  const i=ids.indexOf(id),home:Door=id==='shopkeeper'?'shop':id;
  const door=doors.find(d=>d.id===home)!;
  const start={x:door.x+(door.x>14||id==='muang'?-1:1),z:door.z+1};
  if(party){
    const [x,z]=[[-3.8,-1],[-3.7,1],[-1.85,3.1],[-1.15,-2.65],[1.15,-2.65],[3.8,-1],[3.7,1],[1.85,3.1]][i];
    return {home,start:{x,z},end:{x,z},inside:false};
  }
  const market=[[-3,2],[3,-2],[-4,3.5],[7,-2],[-1,-3],[9,-2],[4,3],[5,-2]][i];
  const evening=[[-8,2],[-2,4],[-11,7],[-5,-8],[3,-7],[13,0],[14,8],[6,-2]][i];
  const [x,z]=time==='AFTERNOON'?market:evening;
  return {home,start,end:time==='MORNING'?start:{x,z},inside:time==='NIGHT'};
}

// A separate target keeps a resident distinct from their front door.
export type Destination=Door|'market'|{npc:Villager};
export function findResident(npc:Villager,time:TimePhase,where:Location,party=false){
  const {home,inside}=schedule(npc,time,party);
  const location:Location=inside?home:'plaza';
  const target:Destination=inside && where!==home?home:{npc};
  return {location,target};
}
