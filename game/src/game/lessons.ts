import {hoePlan} from './plotTools';
import type {GameState,ToolId} from './types';
import type {Door,Villager} from './village';
import {CROP_MAP,getUnitSeedPrice,findHybridRecipe} from './data';

export const steps=['harvest','hoe','plant','water','sleep','sell','buy','breed','friends','done'] as const;
export type Step=typeof steps[number];
export type Lesson={
  status:'active'|'skipped'|'completed'; step:Step;
  proof:Partial<Record<Step,boolean>>;
  hint:boolean; receipt?:{before:number;after:number}; result?:string;
};
export function lesson(step:Step='harvest'):Lesson{
  return {step,status:'active',proof:{},hint:false};
}
export function restoreLesson(value:unknown,legacy:unknown):Lesson{
  if(!value || typeof value!=='object'){
    if(typeof legacy==='number' && Number.isInteger(legacy) && legacy>=0 && legacy<=4){
      const l=lesson(steps[legacy]);
      for(const s of steps.slice(0,legacy))l.proof[s]=true;
      return l;
    }
    return {...lesson(),status:'skipped'};
  }
  const raw=value as Lesson;
  const l=lesson(steps.includes(raw.step)?raw.step:'harvest');
  l.status=raw.status==='active'||raw.status==='completed'?raw.status:'skipped';
  for(const s of steps)if(raw.proof?.[s]===true)l.proof[s]=true;
  l.hint=raw.hint===true;
  if(raw.receipt && Number.isSafeInteger(raw.receipt.before) && Number.isSafeInteger(raw.receipt.after))l.receipt=raw.receipt;
  if(raw.result && Object.hasOwn(CROP_MAP,raw.result))l.result=raw.result;
  return l;
}
export const count=(s:GameState,id:string)=>(s.harvested[id]?.normal??0)+(s.harvested[id]?.golden??0);
export const unreserved = (s: GameState, id: string) => Math.max(0, count(s, id) - reserved(s, id));
export const pair=['carrot','strawberry'];
export type Tip={step:Step;message:string;place:Door;tool?:ToolId;index?:number;seed?:string};
export function tip(s:GameState):Tip{
  const l=s.lesson,p=l.proof;
  const plots=s.plots.filter(x=>x.zone<=s.unlockedZones);
  const ready=plots.filter(x=>x.cropId && x.growthDays>=CROP_MAP[x.cropId].growDays+x.seasonPenalty);
  const dry=s.weather==='RAINY'?[]:plots.filter(x=>x.cropId && !x.watered && !ready.includes(x));
  const stock=Object.keys(s.harvested).filter(id=>unreserved(s,id)>0);
  const missing=pair.filter(id=>!unreserved(s,id) && !plots.some(x=>x.cropId===id));
  const ripe=ready.find(x=>x.cropId==='radish')??ready[0];
  const sale=stock.find(id=>p.breed||!pair.includes(id)||unreserved(s,id)>1);
  const rest:Tip={step:'sleep',place:s.locationId==='home'?'home':'garden',message:s.energy<=0?'พลังหมดแล้ว เข้านอนพักผ่อนกันนะ':'รดน้ำครบแล้ว เข้านอนข้ามวันเพื่อรอต้นอ่อนโต หรือจะปลูกผักเพิ่มก็ได้นะ'};
  const market:Tip={step:'sell',place:'shop',message:'เปิดยุ้งฉางขายผัก แล้วขาย'+CROP_MAP[sale??stock[0]]?.nameTh+' 1 ชิ้นนะ'};
  const breed:Tip={step:'breed',place:'glass',message:!pair.every(id=>unreserved(s,id))?'มีคู่ที่ผสมได้แล้ว ลองเลือกผลผลิตต่างชนิดกันที่โต๊ะผสมนะ':'ที่โต๊ะผสม ลองจับคู่ผักรากสีส้มกับผลไม้สีแดงดูนะ'};
  const canBreed=stock.some(a=>stock.some(b=>a!==b && findHybridRecipe(a,b)));
  if(l.status==='completed')return {step:'friends',message:'ขายและผสมสำเร็จแล้ว ไปทักเพื่อน ให้ของ หรือรับงานแรกกันไหม',place:'hall'};
  if(!p.breed && canBreed && (l.step==='breed'||pair.every(id=>unreserved(s,id))))return breed;
  if(!p.sell && sale && (p.breed||l.step==='sell'||s.energy<=0))return market;
  if(s.energy<=0 && !ripe)return rest;
  if(ripe)return {step:'harvest',place:'garden',tool:'HARVEST',index:ripe.index,message:'เก็บ'+CROP_MAP[ripe.cropId!].nameTh+' ที่แปลงมีหมุดกันนะ'};
  const empty=plots.filter(x=>!x.cropId);
  const fresh=empty.find(x=>!x.tilled && hoePlan(s,x.index).energyCost<=s.energy),bed=empty.find(x=>x.tilled);
  const needCoins=!p.breed && missing.some(id=>!s.seeds[id] && s.coins<getUnitSeedPrice(CROP_MAP[id],s.season));
  const growForSale=(!p.sell||needCoins) && !sale && !plots.some(x=>x.cropId && !pair.includes(x.cropId));
  const seed=(!p.breed && missing.find(id=>s.seeds[id]>0)) ||
    (growForSale && Object.keys(s.seeds).find(id=>s.seeds[id]>0)) || undefined;
  if(seed && empty.length){
    if(!fresh && !bed)return rest;
    if(fresh && (!bed||(!p.hoe && l.step!=='plant')))return {step:'hoe',place:'garden',tool:'HOE',index:fresh.index,message:'ใช้จอบพรวนแปลงหญ้าที่มีหมุดให้เป็นดินพร้อมปลูก'};
    if(bed)return {step:'plant',place:'garden',tool:'SEED',seed,index:bed.index,message:'เลือกเมล็ด'+CROP_MAP[seed].nameTh+' แล้วปลูกลงดินที่พรวนไว้'};
  }
  if(dry.length){
    const x=dry.find(x=>x.cropId==='strawberry')??dry[0];
    return {step:'water',place:'garden',tool:'WATER',index:x.index,message:'รดน้ำ'+CROP_MAP[x.cropId!].nameTh+' ที่หมุดนะ เหลืออีก '+dry.length+' แปลง'};
  }
  if(!p.sell && sale)return market;
  if(!p.breed && canBreed)return breed;
  const buy=(!p.breed && missing[0])||(!p.sell && !sale && !plots.some(x=>x.cropId)?'radish':undefined);
  if(buy && empty.length && !s.seeds[buy]){
    const crop=CROP_MAP[buy];
    if(s.coins<getUnitSeedPrice(crop,s.season)){
      if(sale)return market;
      if(plots.some(x=>x.cropId))return rest;
    }
    return {step:'buy',place:'shop',seed:buy,message:'ไปซื้อเมล็ด'+crop.nameTh+' มาปลูกเพิ่ม ถ้าเงินไม่พอลองใช้แปลงฝึกนะ'};
  }
  return rest;
}
export function saleProof(s:GameState,earned:number,sold:number){
  if(sold<=0||earned<=0||s.lesson.status!=='active')return s.lesson;
  return {...s.lesson,proof:{...s.lesson.proof,sell:true},receipt:{before:s.coins,after:s.coins+earned}};
}

export const jobs={
  daily:{owner:'shopkeeper',title:'ส่งหัวไชเท้าให้ร้านลูน่า',crop:'radish',goal:1,reward:12},
  weekly:{owner:'ton',title:'เก็บเกี่ยวให้ครบใน 7 วัน',crop:'',goal:5,reward:35},
  basket:{owner:'saithan',title:'หาตะกร้าที่สะพานกลาง',crop:'',goal:1,reward:15},
  bouquet:{owner:'rose',title:'จัดช่อวันเกิดให้โรส',crop:'strawberry',goal:2,reward:60},
  mill:{owner:'win',title:'รวบรวมแครอทช่วยซ่อมโรงสี',crop:'carrot',goal:5,reward:100}
} satisfies Record<string,{owner:Villager;title:string;crop:string;goal:number;reward:number}>;
export type Job=keyof typeof jobs;
export type JobHandler=(id:Job,action:'accept'|'find'|'deliver',round:number)=>void;
export const jobIds=Object.keys(jobs) as Job[];
type Entry={start:number;end:number;progress:number;claimed:boolean};
export type Board=Partial<Record<Job,Entry>>;
export function restoreBoard(v:unknown,day:number):Board{
  const board:Board={};
  for(const id of jobIds){
    const e=(v as Board|null)?.[id];
    if(e && Number.isSafeInteger(e.start)&&e.start>0&&e.start<=day && Number.isSafeInteger(e.progress)){
      board[id]={start:e.start,end:deadline(id,e.start),progress:Math.min(jobs[id].goal,Math.max(0,e.progress)),claimed:e.claimed===true};
    }
  }
  return board;
}
function deadline(id:Job,day:number){return id==='mill'?0:day+(id==='daily'?0:6)}
export function current(s:GameState,id:Job){
  const e=s.board[id];
  return e && (!e.end||e.end>=s.day)?e:undefined;
}
export function reserved(s:GameState,crop:string){
  return jobIds.reduce((n,id)=>{
    const e=current(s,id);
    return n+(e&&!e.claimed&&jobs[id].crop===crop?jobs[id].goal-e.progress:0);
  },0);
}
export function jobAction(s:GameState,id:Job,action:'accept'|'find'|'deliver',round:number):GameState{
  const job=jobs[id],e=current(s,id);
  if(action==='accept'){
    if(e||round!==s.day)return s;
    return {...s,board:{...s.board,[id]:{start:s.day,end:deadline(id,s.day),progress:0,claimed:false}}};
  }
  if(!e||e.claimed||round!==e.start)return s;
  if(action==='find'){
    if(id!=='basket'||s.locationId!=='plaza'||e.progress)return s;
    return {...s,board:{...s.board,basket:{...e,progress:1}}};
  }
  const used=job.crop?Math.min(job.goal-e.progress,count(s,job.crop)):0;
  const progress=e.progress+used;
  if(progress<job.goal && (id!=='mill'||!used))return s;
  let harvested=s.harvested;
  if(job.crop){
    const item=harvested[job.crop],normal=Math.min(item.normal,used);
    harvested={...harvested,[job.crop]:{normal:item.normal-normal,golden:item.golden-used+normal}};
  }
  if(progress<job.goal)return {...s,harvested,board:{...s.board,[id]:{...e,progress}}};
  const owner=s.bonds[job.owner];
  const bonds={...s.bonds,[job.owner]:{...owner,score:Math.min(100,owner.score+5)}};
  return {...s,bonds,harvested,coins:s.coins+job.reward,todayStats:{...s.todayStats,coinsEarned:s.todayStats.coinsEarned+job.reward},
    board:{...s.board,[id]:{...e,claimed:true,progress:job.goal}}};
}

export function progress(prev:GameState,next:GameState):GameState{
  const harvested=next.day===prev.day?next.todayStats.harvestedCount-prev.todayStats.harvestedCount:0;
  const week=current(next,'weekly');
  if(harvested>0 && week && !week.claimed)next={...next,board:{...next.board,weekly:{...week,progress:Math.min(5,week.progress+harvested)}}};
  if(next.lesson.status!=='active'||prev.lesson.status!=='active'||prev.screen!=='PLAYING')return next;
  const l={...next.lesson,proof:{...next.lesson.proof}};
  if(harvested>0)l.proof.harvest=true;
  if(next.day>prev.day)l.proof.sleep=true;
  if(prev.plots!==next.plots)next.plots.forEach((x,i)=>{
    const old=prev.plots[i];
    if(!old.tilled && x.tilled)l.proof.hoe=true;
    if(!old.cropId && x.cropId)l.proof.plant=true;
    if(x.cropId && x.watered)l.proof.water=true;
  });
  const result=next.hybridDiscoveryBanner;
  if(result && result!==prev.hybridDiscoveryBanner && next.seeds[result.cropId]>(prev.seeds[result.cropId]??0)){
    l.proof.breed=true;l.result=result.cropId;
  }
  if(l.proof.sell && l.proof.breed){l.status='completed';l.step='friends'}
  else l.step=tip({...next,lesson:l}).step;
  return {...next,lesson:l};
}
