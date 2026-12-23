import {residents} from './residents';
import {ids,type Villager} from './village';
import {CROP_MAP,createInitialPlots} from './data';
import {getSellPrice} from './pricing';
import {reserved} from './lessons';
import type {GameState,PlotTile} from './types';

export const LAND=2400, HIVE=800, ROD=600, LIMIT=3;
export const recipes={
  soup:{name:'ซุปฟักทอง',station:'โรงครัว',crops:['pumpkin','carrot'],fee:16,bonus:65},
  jam:{name:'แยมสตรอว์เบอร์รี',station:'โต๊ะแปรรูป',crops:['strawberry','strawberry'],fee:18,bonus:72},
  cake:{name:'ขนมมันหวาน',station:'เตาอบ',crops:['sweet_potato','sweet_potato'],fee:14,bonus:60},
  flour:{name:'แป้งข้าวโพด',station:'โรงสี',crops:['corn'],fee:10,bonus:34},
  bread:{name:'ขนมปังน้ำผึ้ง',station:'เตาอบ',crops:[],fee:16,bonus:170},
  honey:{name:'น้ำผึ้งดอกไม้',station:'รังผึ้ง',crops:[],fee:12,bonus:48},
  fish:{name:'ปลาอบสมุนไพร',station:'ท่าน้ำ',crops:['garlic'],fee:15,bonus:58}
};
export type Recipe=keyof typeof recipes;
export const recipeIds=Object.keys(recipes) as Recipe[];
export const rates=[90,100,120] as const;
type Input={crop:string;quality:'normal'|'golden';value:number};
export type Lot={jobId:string;recipeId:Recipe;inputs:Input[];fee:number;startedDay:number;readyDay:number;
  status:'cooking'|'ready'|'stock'|'listed';rate:number;parents:string[]};
export type Business={plots:PlotTile[];mill:boolean;bread:boolean;hive:boolean;rod:boolean;lots:Lot[];history:string[]};
export const newBusiness=():Business=>({plots:[],mill:false,bread:false,hive:false,rod:false,lots:[],history:[]});
export const raw=(lot:Lot)=>lot.inputs.reduce((n,i)=>n+i.value,0);
export const price=(lot:Lot,rate=lot.rate)=>Math.round((raw(lot)+lot.fee+recipes[lot.recipeId].bonus)*rate/100);
export const margin=(lot:Lot,rate=lot.rate)=>price(lot,rate)-lot.fee-raw(lot);
export const millOpen=(s:GameState)=>s.business.mill||!!s.board.mill?.claimed;
export const cornDue=(s:GameState)=>millOpen(s)?0:10-2*(s.board.mill?.progress??0);
export const available=(s:GameState,id:string)=>Math.max(0,(s.harvested[id]?.normal??0)-reserved(s,id));
export const stock=(b:Business,id:Recipe)=>b.lots.filter(l=>l.recipeId===id&&l.status==='stock');
export const capacity=(rate:number)=>rate===90?3:rate===100?2:1;
export const queue=(b:Business)=>b.lots.filter(l=>l.status==='cooking'||l.status==='ready');
export const ingredients=(lot:Lot)=>lot.inputs.map(i=>CROP_MAP[i.crop].nameTh+(i.quality==='golden'?' ★':'')).join(' + ')||'น้ำหวานจากรัง';
export function quote(s:GameState,id:Recipe,gold:boolean){
  const b=s.business,r=recipes[id],waiting=queue(b);
  const inputs:Input[]=[],parents:Lot[]=[];
  let reason='';
  if(id==='bread'){
    for(const part of ['flour','honey'] as const){
      const first=stock(b,part)[0];
      if(first){parents.push(first);inputs.push(...first.inputs)}
      else reason='เก็บแป้งและน้ำผึ้งเข้าคลังอย่างละ 1';
    }
    if(!b.bread)reason='รับสูตรจากยายม่วงที่ชุมชน';
  }
  for(const crop of r.crops){
    const h=s.harvested[crop];
    const quality=gold?'golden':'normal';
    const used=inputs.filter(i=>i.crop===crop).length;
    if((h?.[quality]??0)<=used || (h?.normal??0)+(h?.golden??0)-reserved(s,crop)<=used)
      reason='วัตถุดิบไม่พอ หรือกันไว้ส่งภารกิจ';
    inputs.push({crop,quality,value:getSellPrice(CROP_MAP[crop],quality,s)});
  }
  if(id==='flour'&&!millOpen(s))reason='ช่วยวินซ่อมโรงสีก่อน';
  if(id==='honey'&&!b.hive)reason='ตั้งรังผึ้งกับลุงรวงก่อน';
  if(id==='fish'&&!b.rod)reason='รับเบ็ดจากสายธารก่อน';
  if((id==='fish'||id==='honey')&&waiting.some(l=>l.recipeId===id&&l.startedDay===s.day))reason='ทำได้วันละ 1 ครั้ง';
  if(s.coins<r.fee)reason='เหรียญไม่พอ';
  if(waiting.length>=LIMIT)reason='คิวเต็ม รับสินค้าที่เสร็จก่อน';
  if(b.lots.length>=120)reason='คลังเต็ม วางขายสินค้าก่อน';
  const lot:Lot={jobId:s.day+'-'+waiting.filter(j=>j.startedDay===s.day).length,recipeId:id,
    inputs,fee:r.fee+parents.reduce((a,p)=>a+p.fee,0),parents:parents.map(p=>p.jobId),
    startedDay:s.day,readyDay:s.day+1,status:'cooking',rate:100};
  return {lot,reason};
}

export type BusinessAction='land'|'mill'|'bread'|'hive'|'rod'|
  {cook:Recipe;gold:boolean;jobId:string}|{claim:string}|{list:Recipe;qty:number;rate:number;first:string}|{remove:string};
export function operate(s:GameState,a:BusinessAction):GameState{
  const b=s.business;
  const update=(changes:Partial<Business>,cost=0,harvested=s.harvested):GameState=>
    cost>s.coins?s:{...s,coins:s.coins-cost,harvested,business:{...b,...changes}};
  if(a==='land')return b.plots.length||s.unlockedZones!==4?s:update({plots:createInitialPlots('creek')},LAND);
  if(!b.plots.length)return s;
  if(a==='mill'){
    const n=cornDue(s);
    if(!n||available(s,'corn')<n)return s;
    const corn=s.harvested.corn;
    const next=update({mill:true},0,{...s.harvested,corn:{...corn,normal:corn.normal-n}});
    const win=s.bonds.win;
    return {...next,bonds:{...s.bonds,win:{...win,score:Math.min(100,win.score+5)}},
      board:{...s.board,mill:{start:s.board.mill?.start??s.day,end:0,progress:5,claimed:true}},
      coins:s.coins+100,todayStats:{...s.todayStats,coinsEarned:s.todayStats.coinsEarned+100}};
  }
  if(a==='bread')return b.bread||!stock(b,'flour').length?s:update({bread:true});
  if(a==='hive')return b.hive?s:update({hive:true},HIVE);
  if(a==='rod')return b.rod||!b.history.length?s:update({rod:true},ROD);
  if('cook' in a){
    if(!Object.hasOwn(recipes,a.cook))return s;
    const {lot,reason}=quote(s,a.cook,a.gold);
    if(reason||a.jobId!==lot.jobId)return s;
    const harvested={...s.harvested};
    if(!lot.parents.length)for(const {crop,quality} of lot.inputs){
      const h=harvested[crop];
      harvested[crop]={...h,[quality]:h[quality]-1};
    }
    return update({lots:[...b.lots.filter(l=>!lot.parents.includes(l.jobId)),lot]},recipes[a.cook].fee,harvested);
  }
  if('list' in a){
    const items=stock(b,a.list);
    if(!Number.isInteger(a.qty)||a.qty<1||a.qty>items.length||items[0].jobId!==a.first||
      !rates.some(r=>r===a.rate)||a.qty+b.lots.filter(l=>l.status==='listed').length>LIMIT)return s;
    return update({lots:b.lots.map(l=>items.slice(0,a.qty).includes(l)?{...l,status:'listed',rate:a.rate}:l)});
  }
  const claim='claim' in a;
  const item=b.lots.find(l=>l.jobId===(claim?a.claim:a.remove)&&l.status===(claim?'ready':'listed'));
  return !item?s:update({lots:b.lots.map(l=>l===item?{...l,status:'stock',rate:100}:l)});
}

export const tastes:Record<Villager,Recipe[]>={
  may:['jam','cake'],ruang:['honey','bread'],rose:['soup','jam'],muang:['soup','flour'],
  ton:['cake','honey'],saithan:['fish','soup'],win:['flour','bread'],shopkeeper:['fish','jam']
};
export const fans=(id:Recipe)=>ids.filter(npc=>tastes[npc].includes(id));

// Price determines demand as in P.1. Match the fewest non-favorites among distinct buyers.
// At most three items per day, so a bounded search also handles competing favorites.
export function customers(b:Business,day:number){
  const listed=b.lots.filter(l=>l.status==='listed').sort((a,b)=>a.rate-b.rate);
  const sold=listed.filter((l,i)=>i<capacity(l.rate));
  if(!sold.length)return [];
  let best:Villager[]=[],score=-1;
  const chosen:Villager[]=[];
  function match(slot:number,likes:number){
    if(likes+sold.length-slot<=score)return;
    if(slot===sold.length){best=chosen.slice();score=likes;return}
    for(let offset=0;offset<ids.length;offset++){
      const npc=ids[(day+3*slot+offset)%ids.length];
      if(chosen.includes(npc))continue;
      chosen.push(npc);
      match(slot+1,likes+Number(tastes[npc].includes(sold[slot].recipeId)));
      chosen.pop();
    }
  }
  match(0,0);
  return sold.map((lot,slot)=>({lot,slot,npc:best[slot],favorite:tastes[best[slot]].includes(lot.recipeId)}));
}

export function settle(b:Business,day:number){
  const notes:string[]=[],sold:string[]=[],lots:Lot[]=[];
  let revenue=0,ready=0,returned=0,profit=0;
  const buyers=customers(b,day-1);
  const winners=new Map(buyers.map(buyer=>[buyer.lot,buyer]));
  for(const l of b.lots){
    if(l.status==='cooking'&&l.readyDay<=day){lots.push({...l,status:'ready'});ready++}
    else if(l.status!=='listed')lots.push(l);
    else if(!winners.has(l)){lots.push({...l,status:'stock',rate:100});returned++}
    else{
      revenue+=price(l);profit+=margin(l);
      const buyer=winners.get(l)!;
      const line='วันที่ '+(day-1)+' · '+residents[buyer.npc][0]+' ซื้อ'+recipes[l.recipeId].name+' #'+l.jobId+' · '+ingredients(l)+
        (l.parents.length?' · แป้งและน้ำผึ้ง '+l.parents.join(' / '):'')+' · ขาย '+price(l)+' − ค่าผลิต '+l.fee+' − ขายสด '+raw(l)+' = '+margin(l)+(buyer.favorite?' · ♥ ของโปรด':'');
      sold.push(line);
    }
  }
  if(ready)notes.push('สวนริมห้วย · รับสินค้าได้ '+ready+' ชิ้น');
  if(winners.size||returned)notes.push('แผงขาย · ขายได้ '+sold.length+' ชิ้น รับ '+revenue+' เหรียญ · ส่วนต่างจากขายสด '+profit+' · คืนคลัง '+returned+' ชิ้น',...sold);
  return {buyers,business:{...b,lots,history:[...sold,...b.history].slice(0,30)},revenue,notes};
}

export function restoreBusiness(value:unknown,day:number,merge:(p:PlotTile[],data:unknown[])=>PlotTile[]){
  const v=value as Business,b=newBusiness();
  if(!Array.isArray(v?.plots)||v.plots.length!==createInitialPlots('creek').length)return b;
  b.plots=merge(createInitialPlots('creek'),v.plots);
  b.mill=v.mill===true;b.bread=v.bread===true;b.hive=v.hive===true;b.rod=v.rod===true;
  if(Array.isArray(v.history))b.history=v.history.filter(x=>typeof x==='string').slice(0,30).map(x=>x.slice(0,400));
  const seen=new Set<string>();
  if(Array.isArray(v.lots))for(const l of v.lots.slice(0,120)){
    if(!l||!Object.hasOwn(recipes,l.recipeId)||!Number.isSafeInteger(l.startedDay)||l.startedDay<1||l.startedDay>day||
      typeof l.jobId!=='string'||!l.jobId.startsWith(l.startedDay+'-')||!/^\d+-[012]$/.test(l.jobId)||seen.has(l.jobId)||
      !['cooking','ready','stock','listed'].includes(l.status)||!rates.some(r=>r===l.rate)||
      !Array.isArray(l.inputs)||!Array.isArray(l.parents)||!l.parents.every(p=>typeof p==='string'))continue;
    const crops=l.recipeId==='bread'?['corn']:recipes[l.recipeId].crops;
    if(crops.length!==l.inputs.length||!l.inputs.every((i,n)=>i&&i.crop===crops[n]&&['normal','golden'].includes(i.quality)&&Number.isSafeInteger(i.value)&&i.value>0&&i.value<=1000))continue;
    seen.add(l.jobId);
    const fee=recipes[l.recipeId].fee+(l.recipeId==='bread'?recipes.flour.fee+recipes.honey.fee:0);
    b.lots.push({...l,fee,readyDay:l.startedDay+1,status:l.startedDay===day?'cooking':l.status==='cooking'?'ready':l.status});
  }
  return b;
}
