import {BASE_CROPS,HYBRID_CROPS} from './data';
import type {GameState} from './types';

export const batch=45, fee=1500, expressBatch=20, expressFee=4000;
export const themes=[
  {id:'petals',name:'ระบำซากุระ',price:9000,color:'#ffd3df'},
  {id:'wings',name:'ผีเสื้อไพลิน',price:14000,color:'#7be5ff'},
  {id:'lanterns',name:'โคมคืนจันทร์',price:19000,color:'#ffca68'},
  {id:'stars',name:'ฝนดาวลูน่า',price:23000,color:'#e7ccff'},
];
export type Club={sold:number;last:number;owned:string[];active:string};
export function restoreClub(raw?:Partial<Club>):Club{
  const owned=themes.filter(t=>Array.isArray(raw?.owned)&&raw.owned.includes(t.id)).map(t=>t.id);
  const safe=(n=0)=>Number.isSafeInteger(n)&&n>=0?n:0;
  const active=raw?.active??'';
  return {sold:safe(raw?.sold),last:safe(raw?.last),owned,active:owned.includes(active)?active:''};
}
export function saleCredit(s:GameState,n:number){
  return {...s.rewards,club:{...s.rewards.club,sold:Math.min(Number.MAX_SAFE_INTEGER,s.rewards.club.sold+n)}};
}
export function nurseryChoice(s:GameState){
  // A packet already in the bag or growing on a plot cannot be commissioned twice.
  return HYBRID_CROPS.find(c=>!s.almanac[c.id]?.discovered&&!s.seeds[c.id]&&!s.plots.some(p=>p.cropId===c.id));
}
export type ClubAction='express'|'nursery'|'festival'|'equip';
export function clubAction(s:GameState,id:string,action:ClubAction):GameState{
  const club=s.rewards.club;
  const save=(patch:Partial<Club>)=>({...s.rewards,club:{...club,...patch}});
  if(action==='nursery'||action==='express'){
    const express=action==='express';
    const price=express?expressFee:fee, units=express?expressBatch:batch;
    if(express&&(s.unlockedZones<4||club.sold>=batch))return s;
    if(club.last>=s.day||club.sold<units||s.coins<price||nurseryChoice(s)?.id!==id)return s;
    return {...s,coins:s.coins-price,seeds:{...s.seeds,[id]:1},
      rewards:save({sold:club.sold-units,last:s.day})};
  }
  if(action==='equip'){
    if(id&&!club.owned.includes(id))return s;
    return {...s,rewards:save({active:id})};
  }
  if(action!=='festival')return s;
  const theme=themes.find(t=>t.id===id);
  if(!theme||s.unlockedZones<4||club.owned.includes(id)||s.coins<theme.price)return s;
  return {...s,coins:s.coins-theme.price,rewards:save({owned:[...club.owned,id],active:id})};
}

// Look for a missing parent first, then an order ingredient, then seasonal stock.
export function sniffSeed(s:GameState){
  const dog=s.pets.pangpond;
  if(!dog.owned||dog.pettedToday)return;
  const available=(id:string)=>!s.seeds[id]&&!s.plots.some(p=>p.cropId===id);
  const parents=HYBRID_CROPS.filter(c=>!s.almanac[c.id]?.discovered).flatMap(c=>c.parents??[]);
  const wanted=s.orders.flatMap(o=>o.items.filter(i=>{
    const stock=s.harvested[i.cropId];
    return (stock?.normal??0)+(stock?.golden??0)<i.count;
  }).map(i=>i.cropId));
  const seasonal=BASE_CROPS.filter(c=>c.seasons.includes(s.season));
  const candidates=[...parents.filter(id=>!s.harvested[id]?.normal&&!s.harvested[id]?.golden),...wanted,
    ...seasonal.map((_,i)=>seasonal[(s.day+i)%seasonal.length].id)];
  const id=candidates.find(id=>available(id)&&BASE_CROPS.some(c=>c.id===id));
  if(id)return {id,qty:dog.affection>=9?2:1};
}
