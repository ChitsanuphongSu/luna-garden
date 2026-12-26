import {restoreClub,clubAction,sniffSeed,type Club,type ClubAction} from './gardenClub';
import {CROP_MAP,BASE_CROPS,HYBRID_CROPS} from './data';
import {decorById} from './layout';
import {count,reserved,unreserved} from './lessons';
import type {GameState,PetState} from './types';

export type PetId=PetState['id'];
export type Rewards={lastReturnDay:number;streak:number;challenge?:number;club:Club;date:number;visits:number;stamps:number;claimed:string[];care:number;harvest:number;village:number;bonus:number;rose:boolean;basket:boolean;petTip:boolean};
export const today=()=>Math.floor((Date.now()+7*3600000)/86400000);
export function restoreRewards(raw?:Partial<Rewards>,day=today(),gardenDay=Number.MAX_SAFE_INTEGER):Rewards{
 const safe=(n?:number)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0?n:0;
 const date=Math.max(day,safe(raw?.date)),same=date===raw?.date;
 const lastReturnDay=Math.min(gardenDay,safe(raw?.lastReturnDay));
 return {lastReturnDay,streak:Math.min(lastReturnDay,safe(raw?.streak)),club:restoreClub(raw?.club),date,visits:safe(raw?.visits),stamps:safe(raw?.stamps),rose:raw?.rose===true,basket:raw?.basket===true,
   challenge:same && (raw.challenge===0 || raw.challenge===date%challenges.length) ? raw.challenge : undefined,
   petTip:raw?.petTip===true,claimed:same&&Array.isArray(raw?.claimed)?raw.claimed.filter(k=>['visit','care','work','bonus'].includes(k)):[],
   bonus:same?safe(raw.bonus):0,care:same?safe(raw.care):0,harvest:same?safe(raw.harvest):0,village:same?safe(raw.village):0};
}
export function refresh(s:GameState,day=today()){
 return day>s.rewards.date?{...s,rewards:restoreRewards(s.rewards,day)}:s;
}
// Garden days are advanced by play, independently of the device clock and Thai daily gifts.
// Resume credits work already done today. Waking up credits yesterday if still outstanding.
export function welcomeBack(s: GameState, waking = false): GameState {
  if (waking && !s.lastDaySummary) return s;
  const day = waking ? s.day - 1 : s.day;
  const worked = waking
    ? s.lastDaySummary && (s.lastDaySummary.harvestedCountToday > 0 || s.lastDaySummary.ordersCompletedToday > 0)
    : s.todayStats.harvestedCount > 0 || s.todayStats.ordersCompleted > 0;
  const r = s.rewards;
  if (day <= r.lastReturnDay) return s;
  if (!worked) return waking && r.streak ? {...s, rewards: {...r, streak: 0}} : s;
  const streak = day === r.lastReturnDay + 1 ? r.streak + 1 : 1;
  const stamps = Math.min(Number.MAX_SAFE_INTEGER, r.stamps + (streak % 3 === 0 ? 2 : 1));
  return {...s, rewards: {...r, lastReturnDay: day, streak, stamps}};
}

const challenges:[string,number][]=[
 ['ปลูกเมล็ด',2],['ส่งออเดอร์',1],['ให้ของขวัญเพื่อน',1],['ผสมพันธุ์สำเร็จ',1],
 ['เก็บเกี่ยว',5],['รดน้ำต้นไม้',2],['ทักชาวบ้าน',2]
];
// Pick from the pre-action state so spending the last ingredient still earns credit.
function dailyChallenge(s: GameState) {
  const { date, challenge, bonus } = s.rewards;
  const scheduled = date % challenges.length;
  if (challenge !== undefined) return challenge;
  if (bonus > 0) return scheduled;
  if (scheduled === 2) {
    const met = Object.values(s.bonds).some(b => b.talk > 0 || b.gift > 0);
    if (!met || !Object.keys(s.harvested).some(id => unreserved(s, id) > 0)) return 0;
  }
  if (scheduled === 3) {
    const learned = s.visited.includes('glass') || s.lesson.proof.breed ||
      HYBRID_CROPS.some(c => s.almanac[c.id]?.discovered);
    if (!learned || !HYBRID_CROPS.some(c => c.parents?.every(id => unreserved(s, id) > 0))) return 0;
  }
  return scheduled;
}

export function recordRewards(prev:GameState,s:GameState){
 if(prev.screen!=='PLAYING'||s.day!==prev.day)return s;
 const r={...s.rewards};
 const pet=Object.values(s.pets).some(p=>p.affection>prev.pets[p.id].affection);
 if(pet){r.care=1;r.petTip=true}
 r.harvest=Math.min(3,r.harvest+Math.max(0,s.todayStats.harvestedCount-prev.todayStats.harvestedCount));
 if(Object.keys(s.bonds).some(k=>{
   const id=k as keyof GameState['bonds'];
   return s.bonds[id].talk>prev.bonds[id].talk;
 }))r.village=1;
 const index = dailyChallenge(prev);
 r.challenge = index;
 const delta=()=>{
   const friends=Object.keys(s.bonds) as (keyof GameState['bonds'])[];
   switch(index){
     case 0:return s.plots.filter((p,i)=>p.cropId&&!prev.plots[i].cropId).length;
     case 1:return s.todayStats.ordersCompleted-prev.todayStats.ordersCompleted;
     case 2:return Number(friends.some(k=>s.bonds[k].gift>prev.bonds[k].gift));
     case 3:return Number(!!s.hybridDiscoveryBanner&&s.hybridDiscoveryBanner!==prev.hybridDiscoveryBanner);
     case 4:return s.todayStats.harvestedCount-prev.todayStats.harvestedCount;
     case 5:return s.plots.filter((p,i)=>p.cropId&&prev.plots[i].cropId&&p.watered&&!prev.plots[i].watered).length;
     default:return Number(friends.some(k=>s.bonds[k].talk>prev.bonds[k].talk));
   }
 };
 r.bonus=Math.min(challenges[index][1],r.bonus+Math.max(0,delta()));
 r.rose ||= !!s.board.bouquet?.claimed;
 r.basket ||= !!s.board.basket?.claimed;
 return {...s,rewards:r};
}
type Gift={coins?:number;fert?:number;seeds?:string;stamps?:number};
export function gifts(s:GameState){
 const r=s.rewards;
 const task = dailyChallenge(s);
 const [challenge,target]=challenges[task];
 const pick=BASE_CROPS[r.date%BASE_CROPS.length].id;
 const week:Gift[]=[{coins:20},{seeds:pick},{fert:1},{coins:35},{stamps:2},{fert:2},{stamps:5,coins:60}];
 const index=(r.visits+6*Number(r.claimed.includes('visit')))%7;
 const social=task===4||(task!==6&&r.date%2===0);
 return [
   {id:'visit',name:'ของขวัญวันที่ '+(index+1)+' จาก 7',ready:true,gift:week[index]},
   {id:'care',name:'ลูบสัตว์เลี้ยง '+r.care+'/1',ready:r.care>0,gift:{stamps:1}},
   {id:'work',name:social?'ทักชาวบ้าน '+r.village+'/1':'เก็บเกี่ยว '+r.harvest+'/3',
     ready:social?r.village>0:r.harvest>=3,gift:{stamps:1,coins:15}},
   {id:'bonus',name:challenge+' '+r.bonus+'/'+target,ready:r.bonus>=target,gift:{fert:1,stamps:1}}
 ];
}
export function giftText(g:Gift){
 return [g.coins&&g.coins+' เหรียญ',g.seeds&&'เมล็ด'+CROP_MAP[g.seeds].nameTh+' ×2',g.fert&&'ปุ๋ย ×'+g.fert,g.stamps&&'แสตมป์ ×'+g.stamps].filter(Boolean).join(' · ');
}
export function unlocked(s:GameState,id:string){
 if(s.ownedDecors.includes(id))return true;
 if(id==='rose_arch')return s.rewards.rose||!!s.almanac.rose_radish?.discovered;
 if(id==='basket')return s.rewards.basket;
 if(id==='ribbon')return count(s,'strawberry')>reserved(s,'strawberry');
 if(id.startsWith('friend_'))return s.bonds[id.slice(7) as keyof GameState['bonds']]?.score>=100;
 return true;
}
export function cost(id:string){return Math.ceil((decorById.get(id)?.price??0)/60)}
export function reward(s:GameState,id:string,method:'claim'|'buy'|'stamp'|ClubAction,date:number){
 const r=s.rewards;
 if(date!==r.date)return s;
 if(method==='express'||method==='nursery'||method==='festival'||method==='equip')return clubAction(s,id,method);
 if(method==='claim'){
   const entry=gifts(s).find(x=>x.id===id);
   if(!entry?.ready||r.claimed.includes(id))return s;
   const g:Gift=entry.gift;
   return {...s,coins:s.coins+(g.coins??0),fertilizerCount:s.fertilizerCount+(g.fert??0),
     seeds:g.seeds?{...s.seeds,[g.seeds]:(s.seeds[g.seeds]??0)+2}:s.seeds,
     rewards:{...r,visits:r.visits+Number(id==='visit'),claimed:[...r.claimed,id],stamps:r.stamps+(g.stamps??0)}};
 }
 const d=decorById.get(id);
 if(!d||s.ownedDecors.includes(id)||!unlocked(s,id))return s;
 const stamps=method==='stamp'?cost(id):0,price=method==='buy'?d.price:0;
 if((method==='stamp'&&(!d.collection||!stamps))||s.coins<price||r.stamps<stamps)return s;
 let harvested=s.harvested;
 if(id==='ribbon'){
   const berry={...harvested.strawberry};
   if(berry.normal)berry.normal--;else berry.golden--;
   harvested={...harvested,strawberry:berry};
 }
 return {...s,coins:s.coins-price,harvested,ownedDecors:[...s.ownedDecors,id],rewards:{...r,stamps:r.stamps-stamps}};
}
export type Claim=(id:string,method:'claim'|'buy'|'stamp'|ClubAction,date:number)=>void;
export const skills={mochi:'ฝนจิ๋ว · รดแปลงแห้งเพิ่ม',pangpond:'อุ้งเท้าขยัน · พรวนดินว่าง',marmalade:'ปุ๋ยนำโชค · ใส่ปุ๋ยให้ต้นอ่อน'};
export function petSkill(s:GameState,id:PetId){
 const p=s.pets[id];
 if(!p.owned||p.pettedToday)return {plots:s.plots,n:0,packet:undefined};
 let n=0;
 const plots=s.plots.map(x=>{
   if(x.zone>s.unlockedZones||n>=(p.affection>=9?2:1))return x;
   if(id==='pangpond'&&!x.tilled&&!x.cropId){n++;return {...x,tilled:true,watered:s.weather==='RAINY'}}
   if(!x.cropId||x.growthDays>=CROP_MAP[x.cropId].growDays+x.seasonPenalty)return x;
   if(id==='mochi'&&!x.watered){n++;return {...x,watered:true}}
   if(id==='marmalade'&&!x.fertilized){n++;return {...x,fertilized:true}}
   return x;
 });
 return {plots:n?plots:s.plots,n,packet:id==='pangpond'&&!n?sniffSeed(s):undefined};
}
