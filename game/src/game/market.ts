import { afterWork } from './sky';
import type {GameState,Season} from './types';
import {BASE_CROPS,CROP_MAP,HYBRID_CROPS,getUnitSeedPrice,GAME_ECONOMY} from './data';
import {count,reserved} from './lessons';

export type Market={day:number;featured?:string;sold:Record<string,number>;planted:string[];kitchen:boolean};
export type Trade=(key:string,day:number)=>void;
export type Offer={key:string;title:string;description:string;price:number;left:number;ids:string[];energy:number;fertilizer:number;lock:string};
export const visiting=(day:number)=>day%7===3||day%7===6;
export function nextVisit(day:number){
 let next=day+1;
 while(!visiting(next))next++;
 return next;
}
export function marketFor(day:number,raw?:Partial<Market>|null,almanac?:GameState["almanac"]):Market{
 const sold:Record<string,number>={};
 if(raw?.day===day)for(const [key,n] of Object.entries(raw.sold??{})){
   if(/^[a-z]+$/.test(key)&&Number.isSafeInteger(n)&&n>0)sold[key]=Math.min(9,n);
 }
 const planted=Array.isArray(raw?.planted)?BASE_CROPS.filter(c=>raw.planted!.includes(c.id)).map(c=>c.id).slice(0,2):[];
 const known=HYBRID_CROPS.filter(c=>almanac?.[c.id]?.discovered);
 const featured=raw?.day===day?(typeof raw.featured==='string'&&CROP_MAP[raw.featured]?.isHybrid?raw.featured:undefined):known.length?known[day%known.length].id:undefined;
 return {day,featured,sold,planted,kitchen:raw?.kitchen===true};
}
export function recordPlant(m:Market,season:Season,id:string):Market{
 const crop=CROP_MAP[id];
 return !crop||crop.isHybrid||!crop.seasons.includes(season)||m.planted.includes(id)||m.planted.length>=2?
   m:{...m,planted:[...m.planted,id]};
}
export function offers(s:GameState){
 const {day,market}=s;
 const seasonal=BASE_CROPS.filter(c=>c.seasons.includes(s.season));
 const pick=(offset:number)=>seasonal[(day-1+offset)%seasonal.length].id;
 const list:Offer[]=[];
 function add(key:string,title:string,description:string,ids:string[],stock:number,discount:number,lock='',energy=0,fertilizer=0){
   const value=ids.reduce((sum,id)=>sum+getUnitSeedPrice(CROP_MAP[id],s.season),0)+energy*2+fertilizer*GAME_ECONOMY.fertilizerPrice1;
   const price=Math.ceil(value*(100-Math.min(discount,20))/100);
   list.push({key,title,description,ids,price,left:Math.max(0,stock-(market.sold[key]??0)),lock,energy,fertilizer});
 }
 const bread=day%2===1;
 add('bread','เตาอุ่นของวิน',bread?'ขนมปังน้ำผึ้ง':'ขนมปังฟักทอง',[],2,0,
   s.timePhase==='NIGHT'?'เตาปิดตอนกลางคืน กลับมาพรุ่งนี้':s.energy>=s.maxEnergy?'พลังเต็มแล้ว ใช้พลังทำสวนก่อนซื้อ':'',bread?5:8);
 add('flowers','แผงดอกไม้โรส','คู่ดอกไม้ประจำวัน',[day%2?'lavender':'sunflower',pick(0)],3,10);
 add('night','ตลาดใต้แสงจันทร์','ถุงเพาะแสงดาว',[pick(2)],1,20,s.timePhase==='NIGHT'?'':'เปิดยามค่ำเมื่อพลังเหลือไม่เกิน 16%',0,2);
 add('travel','พ่อค้าเดินทาง','เมล็ดต่างฤดู',[0,1,2].map(i=>{
   const pool=BASE_CROPS.filter(c=>!c.seasons.includes(s.season));
   return pool[(day+i)%pool.length].id;
 }),1,20,visiting(day)?'':'มาอีกครั้งวันที่ '+nextVisit(day));
 const ton=market.planted.length>=2||s.bonds.ton.score>=10;
 add('ton','เรือนเพาะของต้น','ชุดทดลองปลูก',[pick(1),pick(2),pick(3)],2,15,ton?'':'ปลูกพืชประจำฤดูต่างชนิด '+market.planted.length+'/2 หรือ ♥ 1');
 add('muang','ครัวยายม่วง','ชุดเมล็ดสวนครัว',['carrot','cabbage','garlic','chili'],2,15,
   market.kitchen||s.bonds.muang.score>=10?'':'ส่งแครอทกับกะหล่ำอย่างละ 1 หรือ ♥ 1');
 const rare=market.featured;
 if(rare && s.almanac[rare]?.discovered)add('moon','แผงนักสะสม','พันธุ์ผสมที่ค้นพบ',[rare],1,15,
   s.timePhase==='NIGHT'?'':'เปิดยามค่ำเมื่อพลังเหลือไม่เกิน 16%');
 return list;
}
export const kitchenItems=['carrot','cabbage'];
export function canDeliver(s:GameState){
 return kitchenItems.every(id=>count(s,id)>reserved(s,id));
}
export function trade(s:GameState,key:string,day:number):GameState{
 if(day!==s.day||s.market.day!==day)return s;
 if(key==='deliver'){
   if(s.market.kitchen||s.bonds.muang.score>=10||!canDeliver(s))return s;
   const harvested={...s.harvested};
   for(const id of kitchenItems){
     const item={...harvested[id]};
     if(item.normal)item.normal--;else item.golden--;
     harvested[id]=item;
   }
   return {...s,harvested,market:{...s.market,kitchen:true}};
 }
 const offer=offers(s).find(o=>o.key===key);
 if(!offer||offer.lock||!offer.left||s.coins<offer.price)return s;
 const seeds={...s.seeds};
 for(const id of offer.ids)seeds[id]=(seeds[id]??0)+1;
 const sold={...s.market.sold,[key]:(s.market.sold[key]??0)+1};
 const energy = Math.min(s.maxEnergy, s.energy + offer.energy);
 return {...s,coins:s.coins-offer.price,seeds,market:{...s.market,sold},
   fertilizerCount:s.fertilizerCount+offer.fertilizer,energy,
   timePhase:energy > s.energy ? afterWork(s, energy) : s.timePhase};
}
