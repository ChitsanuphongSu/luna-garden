import {arcs} from './friendStories';
import {promptFor} from './storyDirection';
import type {GameState,Season} from './types';
import {ids,levels,type Villager} from './village';
import {residents} from './residents';
import {HYBRID_CROPS} from './data';

export type Speaker=Villager|'mochi';
type Line=[Speaker,string];
type Trigger='arrival'|'sale'|'bloom'|'heart'|'birthday'|'festival'|'stars'|'kitchen'|'mochi'|'finale';
export type Chapter={storyId:string;title:string;trigger:Trigger;priority:number;rewardId:string;stamp:string;
  conditions:(s:GameState)=>boolean;lines:Line[]};
function chapter(storyId:string,title:string,trigger:Trigger,priority:number,stamp:string,
  conditions:Chapter['conditions'],lines:Line[]):Chapter{
  return {storyId,title,trigger,priority,stamp,conditions,lines,rewardId:'stamp-'+storyId};
}
const seasons:Season[]=['SPRING','SUMMER','AUTUMN','WINTER'];
const friends:Record<Villager,[string,string,string,string]>={
  may:['ด้ายเส้นสุดท้าย','🧵','ฉันเก็บชายผ้ากันเปื้อนของแม่ไว้หลายปี ตัดใจใช้ไม่ได้สักที','วันนี้เอามาเย็บเป็นกระเป๋าใส่เมล็ดแล้วนะ เวลาเธอเดิน แม่จะได้ไปเที่ยวสวนด้วย'],
  ruang:['เสียงในรัง','🍯','วันที่ผมย้ายมา ผมยืนเคาะรังเปล่าทุกเช้า กลัวว่าผึ้งจะหาบ้านไม่เจอ','เช้าวันหนึ่งมีเสียงหึ่งตอบมา จากดอกเล็ก ๆ ตรงรั้วสวนของคุณนั่นเอง'],
  rose:['ดอกไม้หน้าต่าง','🌷','ช่อแรกที่ฉันจัดขายไม่ออกเลยค่ะ ก็เลยเอาไปวางริมหน้าต่าง','เช้าวันถัดมา มีแก้วน้ำใบเล็กวางรองก้านไว้ ใครกันนะที่เห็นว่ามันหิวน้ำ'],
  muang:['เก้าอี้ตัวเตี้ย','🥣','เมื่อก่อนป้าต้องคอยยกเด็กตัวเล็ก ๆ ขึ้นมาชิมซุป หม้อนี้สูงเกินไป','เดี๋ยวนี้เด็กคนนั้นเปิดร้านเมล็ดแล้ว เก้าอี้ตัวนี้ยกให้โมจินะจ๊ะ'],
  ton:['ป้ายที่ไม่มีชื่อ','🌱','ผมเคยถอนต้นกล้าที่ไม่มีป้ายชื่อทิ้งไปเกือบหมด เหลืออยู่ต้นหนึ่ง','มันบานก่อนต้นอื่นเสียอีก ตั้งแต่นั้นผมเขียนป้ายว่า รอดูกันเถอะ'],
  saithan:['เรือใบไม้','🍃','ตอนเด็กฉันลอยเรือใบไม้ไปใต้สะพานทุกวัน เผื่อปลาจะอยากไปเที่ยว','วันนี้มีเรือลอยกลับมา ในเรือมีเมล็ดหนึ่งเมล็ดกับรอยฟันจิ๋วสองซี่'],
  win:['จังหวะโรงสี','🌾','คืนแรกที่โรงสีเงียบ ผมนอนไม่หลับเลย คิดถึงเสียงกุกกักของพ่อ','พอรุ่งเช้ามีคนมาเคาะประตูเป็นจังหวะเดิม เล็บเท้าโมจินี่เอง'],
  shopkeeper:['ลายมือบนซอง','✉️','ฉันเคยคิดว่าคนที่เขียนว่า ยินดีต้อนรับ บนซองแรก ต้องลายมือสวยมาก','พอเปิดดูดี ๆ เป็นรอยอุ้งเท้าเลอะดินต่างหาก ฉันเลยเก็บมันมาจนวันนี้']
};
// The order is the calendar, independent of the order of NPCs in the village.
const birthdays:Record<Villager,[Season,number,string]>={
  may:['SPRING',3,'ใครเย็บดอกไม้ติดมุมการ์ดให้นะ ฝีเข็มเบี้ยวไปนิด… เหมือนตอนฉันหัดเย็บเลย'],
  ruang:['SPRING',6,'หอมจัง ใช้ขี้ผึ้งจากรังแรกของผมผนึกซองด้วยหรือ ผมจำกลิ่นดอกส้มปีนั้นได้'],
  rose:['SUMMER',3,'ดอกไม้ทุกดอกในนี้มาจากช่อที่ฉันเคยจัดให้พวกคุณนี่คะ เก็บทับไว้ในหนังสือกันหมดเลยเหรอ'],
  muang:['SUMMER',6,'วันนี้ป้าไม่ต้องเข้าครัวจริง ๆ เหรอจ๊ะ งั้นป้าขอนั่งกินขนมตรงกลางระหว่างเธอกับโมจินะ'],
  ton:['AUTUMN',3,'ทุกคนเขียนคำอวยพรลงบนป้ายต้นกล้าให้ผมด้วย ปีนี้ทั้งแปลงคงมีแต่คำดี ๆ งอกขึ้นมา'],
  saithan:['AUTUMN',6,'พับการ์ดเป็นเรือด้วยเหรอ วันนี้ขอเก็บไว้บนฝั่งสักลำนะ ฉันอยากอ่านอีกหลายรอบเลย'],
  win:['WINTER',3,'พอคลี่การ์ดออก ใบพัดกระดาษก็หมุนด้วยลมหายใจผมเอง ทำไมอยู่ ๆ ถึงอยากร้องไห้นะ'],
  shopkeeper:['WINTER',6,'นานแค่ไหนแล้วนะที่ฉันเป็นคนเขียนคำต้อนรับให้คนอื่น วันนี้มีซองจ่าหน้าถึงฉันด้วย']
};
const festivals:[Villager,string,string,string][]=[
  ['rose','กลีบแรกของปี','🌸','ลอยกลีบไม้จากสวนคนละกลีบนะคะ พอน้ำพุหมุน ไม่มีใครบอกได้เลยว่ากลีบไหนมาจากบ้านไหน'],
  ['saithan','เรือรับลม','⛵','เรือใบนั้นวนอยู่ที่เดิมตั้งนาน พอทุกคนช่วยกันเป่าคนละนิด ก็ถึงฝั่งจนได้'],
  ['win','รวงข้าวผูกโบ','🌾','พ่อเคยผูกรวงแรกไว้ข้างน้ำพุ ปีนี้ผมเอามาสองรวง เผื่อมืออีกคู่ที่มาช่วยกัน'],
  ['may','ผ้าพันคอน้ำพุ','🧣','ปีนี้ทุกบ้านถักคนละช่วง ยาวพอจะพันรอบน้ำพุแล้ว ยังเหลือพอให้หูโมจิอีกนะ']
];
export const stories:Chapter[]=[
  chapter('letter','จดหมายใต้ประตู','arrival',1,'💌',()=>true,[
    ['mochi','{name}… อย่าเพิ่งเปิดประตูนะ! ปลายหูโมจิติดอยู่ใต้ซองจดหมาย'],
    ['mochi','ดูสิ มีรอยดินรูปอุ้งเท้าพอดีกับเท้าโมจิเลย ข้างในเขียนว่า…'],
    ['shopkeeper','ถึงคนที่เพิ่งย้ายมา ฉันชื่อลูน่า เมล็ดในซองนี้เป็นของฝากจากคนที่เคยดูแลสวนก่อนเธอ'],
    ['shopkeeper','ไม่ต้องส่งอะไรคืนฉันหรอกจ้ะ แค่เก็บซองเปล่าใบนี้ไว้ก่อนนะ'],
    ['mochi','งั้นฝากไว้กับโมจิเอง ใต้หมอนมีที่ว่างพอดีเลย']]),
  chapter('basket','ตะกร้าใบแรก','sale',2,'🧺',s=>s.rewards.club.sold>0||!!s.lesson.proof.sell,[
    ['mochi','ขายผักได้แล้ว… อ๊ะ ทำไมก้นตะกร้ายังอุ่นอยู่เลย'],
    ['muang','ป้าแอบใส่ขนมไว้สองชิ้นจ้ะ ชิ้นหนึ่งของคนปลูก อีกชิ้นของคนเฝ้าสวน'],
    ['shopkeeper','ตอนฉันขายผักครั้งแรก ป้าก็ทำแบบนี้ ตอนนั้นฉันกินทั้งสองชิ้นเลย'],
    ['mochi','{name} กินครึ่งนี้นะ อีกครึ่งห่อกลับไปให้ลูน่ากัน วันนี้เธอเฝ้าร้านคนเดียว']]),
  chapter('moon','ดอกไม้ใต้แสงจันทร์','bloom',3,'🌙',s=>!!s.hybridDiscoveryBanner,[
    ['ton','มาดูใกล้ ๆ สิ ต้นใหม่ของเรามีสีของทั้งสองต้นอยู่ในใบเดียวกันเลย'],
    ['mochi','กลีบดอกใต้แสงจันทร์เหมือนรอยบนซองของลูน่าเลย โมจิเอามาด้วยนะ'],
    ['shopkeeper','จำซองเปล่าได้ไหมจ๊ะ ตอนฉันย้ายมา ก็มีคนฝากเมล็ดไว้ใต้ประตูเหมือนกัน'],
    ['shopkeeper','ฉันจะเก็บเมล็ดจากสวนของเราใส่ซองนี้ ฝากไว้ให้คนรุ่นต่อไป วันที่เขาเพิ่งมาถึง'],
    ['mochi','ขอโมจิประทับเท้าตรงนี้นะ… เขาจะได้รู้ว่ามีคนรอเขาอยู่']]),
  chapter('doorstep','คืนที่ประตูแง้มอยู่','mochi',4,'🐾',s=>s.pets.mochi.affection>=2,[
    ['mochi','เคยสงสัยไหม ทำไมโมจิต้องนอนหันหูไปทางประตูทุกคืน'],
    ['shopkeeper','คืนนั้นฝนตกหนัก ฉันได้ยินเสียงข่วนประตู พอเปิดดู มีลูกกระต่ายตัวเปียกกอดซองเมล็ดอยู่'],
    ['mochi','ลมพัดซองมาจากร้าน โมจิวิ่งตามเก็บให้ แต่พอถึงหน้าบ้าน… ไม่กล้าเคาะ'],
    ['shopkeeper','ฉันเลยแง้มประตูไว้ วางผ้าแห้งลงข้างตัว แล้วนั่งรอจนเจ้าตัวเล็กขยับเข้ามาเอง'],
    ['mochi','เช้าวันนั้นซองแห้งแล้ว แต่รอยเท้าโมจิยังอยู่ ลูน่าบอกว่านั่นเป็นลายเซ็นแรกของโมจิ']]),
  chapter('stitch','ด้ายสีแอปริคอต','mochi',4,'🧣',s=>s.pets.mochi.affection>=3,[
    ['mochi','ใต้หมอนโมจิมีผ้าผืนหนึ่ง เก่าจนต้องพับซ่อนรอยขาดไว้เลย'],
    ['may','จำได้สิ ลูน่าหอบผ้าเช็ดตัวผืนใหญ่มาให้ฉันตัดเป็นผ้าพันคอผืนจิ๋ว'],
    ['mochi','วันนั้นโมจินั่งเฝ้าจักรเย็บผ้า จนเมย์ต้องเย็บเบาะให้เพิ่มอีกใบ'],
    ['may','พอเย็บเสร็จ โมจิกลับคาบผ้าพันคอไปห่มซองเมล็ด กลัวว่าเมล็ดจะหนาวเหมือนตัวเอง'],
    ['mochi','เมล็ดก็ต้องรอใครสักคนมาเปิดซองเหมือนกันนี่นา']]),
  chapter('homecoming','คนที่ได้ยินเสียงกลับบ้าน','mochi',4,'🏡',s=>s.pets.mochi.affection>=4,[
    ['mochi','ก่อนที่ {name} จะมา โมจิเคยนั่งตรงประตูนี้ทุกเย็นเลย'],
    ['shopkeeper','ฉันถามว่า รอให้คนมาเก็บซองหรือ เจ้าตัวเล็กส่ายหูจนผ้าพันคอหลุด'],
    ['mochi','ตอนนั้นโมจิคิดว่า ถ้าใครมาถึงแล้วไม่กล้าเคาะเหมือนเรา จะทำยังไงดี'],
    ['mochi','ก็เลยเอาหูแนบพื้นไว้ พอได้ยินเสียงเท้าเธอ โมจิรีบมุดไปดันซองใต้ประตู… แล้วหูก็ติด'],
    ['shopkeeper','ทีนี้รู้แล้วนะจ๊ะ ว่าทำไมจดหมายถึงมาถึงมือเธอพอดี'],
    ['mochi','ตอนนี้โมจิยังเงี่ยหูฟังทุกเย็นนะ แต่คราวนี้จำเสียงเท้าคนที่กลับบ้านได้แล้ว']]),
  chapter('stars','ไปรษณีย์หิ่งห้อย','stars',4,'💫',s=>s.weather==='STARFALL'&&s.timePhase==='NIGHT',[
    ['mochi','หิ่งห้อยพาโมจิไปเจอจดหมายจากหอดูดาว ลองฟังนะ'],
    ['ton','คืนดาวตก ลองมองหาแสงบนต้นลูกผสม แล้วลองจับคู่พริกกับมะเขือเทศดูสิ'],
    ['mochi','ถ้าเนรมิตดาวให้ตกลงในกระถางได้ โมจิจะยกไปไว้ข้างเตียงเลย']]),
  chapter('table','ที่นั่งริมหน้าต่าง','kitchen',5,'🍞',s=>s.business.history.length>0,[
    ['muang','รู้ไหมว่าใครเป็นคนแรกที่มารอหน้าแผงของเธอ ตั้งแต่ยังตั้งโต๊ะไม่เสร็จเลย'],
    ['mochi','โมจิแค่มาวางเก้าอี้ไว้สองตัวเองนะ'],
    ['muang','ตัวหนึ่งให้คนที่มาซื้อ อีกตัวให้คนขายได้นั่งพักด้วยกันจ้ะ']]),
  ...festivals.map(([npc,title,stamp,line],i)=>chapter('festival-'+seasons[i],title,'festival',6,stamp,
    s=>s.season===seasons[i]&&s.dayOfSeason===7,[
      ['mochi','มารวมกันที่น้ำพุเร็ว ทุกคนเว้นที่ตรงนี้ไว้ให้เรา'],[npc,line],
      ['mochi','คราวหน้าเรามากันก่อนนะ โมจิอยากเป็นคนเว้นที่ให้คนอื่นบ้าง']])),
  ...ids.flatMap(npc=>{
    const [season,day,reply]=birthdays[npc];
    const [title,stamp,a,b]=friends[npc],name=residents[npc][0];
    const {worry,close}=arcs[npc];
    return [
      chapter('help-'+npc,worry[0],'heart',9,stamp,s=>s.bonds[npc].score>=levels[3],
        [['mochi','{name} วันนี้'+name+'ดูเงียบไปหน่อย เราไปนั่งด้วยกันเถอะ'],[npc,worry[1]],[npc,worry[2]],['mochi','โมจิขออยู่ช่วยด้วยนะ ถึงจะตัวเล็กแต่รอเป็นเพื่อนเก่งมากเลย']]),
      chapter('promise-'+npc,close[0],'heart',10,stamp,s=>s.bonds[npc].score>=levels[5],
        [[npc,'ดีใจที่เธอแวะมานะ {name} มีเรื่องที่อยากเล่าให้ฟังพอดี'],[npc,close[1]],[npc,close[2]],['mochi','วันนี้ขอโมจิเดินกลับบ้านช้า ๆ นะ อยากจำเรื่องนี้ไปนาน ๆ']]),
      chapter('heart-'+npc,title,'heart',7,stamp,s=>s.bonds[npc].score>=levels[1],
        [['mochi','วันนี้'+name+'ชวนเรามานั่งข้าง ๆ ฟังด้วยกันนะ'],[npc,a],[npc,b]]),
      chapter('birthday-'+npc,'วันเกิดของ'+name,'birthday',8,'🎂',
        s=>s.season===season&&s.dayOfSeason===day,[
          ['mochi','เบา ๆ นะ ซ่อนการ์ดไว้ข้างน้ำพุก่อน… อ้าว '+name+' มาแล้ว!'],
          [npc,reply],
          ['mochi','ปีหน้าเราจะเขียนให้เต็มอีกด้านเลย สุขสันต์วันเกิดนะ '+name]])];
  }),
  chapter('envelope','ซองเมล็ดใบต่อไป','finale',11,'💌',s=>s.day>28&&s.pets.mochi.affection>=4&&
    ids.every(n=>s.bonds[n].score>=levels[3])&&['letter','basket','moon'].every(id=>s.journal.claimed.includes('stamp-'+id)),[
    ['mochi','{name} ได้ยินเสียงเคาะไหม ก๊อก ก๊อก… คราวนี้มาจากลานน้ำพุ ทุกคนรอเราอยู่'],
    ['shopkeeper','เมย์เย็บถุงใบนี้ วินเอาแป้งมาทำกาวติดซอง ส่วนเมล็ดข้างใน ทุกบ้านแบ่งมาคนละนิด'],
    ['shopkeeper','วันแรกเธอเป็นคนเปิดซอง วันนี้ขอให้เธอเขียนถึงคนที่จะมาเปิดซองใบต่อไปนะจ๊ะ'],
    ['mochi','ขอประทับเท้าข้างลายมือเธอนะ คราวนี้โมจิจะระวังหู… สัญญา!'],
    ['shopkeeper','ขยับเข้ามาใกล้กันอีกนิดนะ ให้คนที่เปิดซองมองเห็นหน้าทุกคนที่รอเขาอยู่'],
    ['mochi','กลับบ้านกันเถอะ {name}… คืนนี้โมจิไม่ต้องเงี่ยหูรอฟังเสียงเท้าแล้ว เราเดินกลับด้วยกันนี่นา']])
].sort((a,b)=>a.priority-b.priority);
export type Journal={favorites:string[];letter:string;answers:Record<string,number>;cards:string[];off:boolean;seen:string[];skipped:string[];claimed:string[];pending:string[];cursor:number};
export const blankJournal=():Journal=>({favorites:[],letter:'',answers:{},cards:[],off:false,seen:[],skipped:[],claimed:[],pending:[],cursor:0});
export const lookup=(id:string)=>stories.find(c=>c.storyId===id);
export function unlock(s:GameState,archive=false,legacy=false):GameState{
  const j=s.journal;
  if(j.claimed.length===stories.length)return s;
  const fresh=stories.filter(c=>c.trigger!=='finale'&&!j.claimed.includes(c.rewardId)&&(c.conditions(s)||
    (legacy&&c.trigger==='bloom'&&HYBRID_CROPS.some(c=>s.almanac[c.id]?.discovered))));
  const finale=lookup('envelope')!;
  if(!j.claimed.includes(finale.rewardId)&&finale.conditions({...s,journal:{...j,claimed:j.claimed.concat(fresh.map(c=>c.rewardId))}}))fresh.push(finale);
  if(!fresh.length)return s;
  const silent=archive||j.off;
  // Side chapters are invitations in the book. Never open a dialog while steering.
  const automatic=fresh.filter(c=>['arrival','sale','bloom','kitchen','finale'].includes(c.trigger));
  return {...s,journal:{...j,claimed:j.claimed.concat(fresh.map(c=>c.rewardId)),
    skipped:j.skipped,
    pending:silent?j.pending:j.pending.concat(automatic.map(c=>c.storyId))}};
}
export function restoreJournal(s:GameState,raw:unknown){
  if(!raw||typeof raw!=='object')return unlock({...s,journal:blankJournal()},true,true);
  const r=raw as Partial<Journal>;
  const valid=(a:unknown):string[]=>Array.isArray(a)?[...new Set(a.filter(id=>typeof id==='string'&&lookup(id)))]:[];
  const claimed=stories.filter(c=>Array.isArray(r.claimed)&&r.claimed.includes(c.rewardId)).map(c=>c.rewardId);
  const known=(id:string)=>claimed.includes(lookup(id)!.rewardId);
  const seen=valid(r.seen).filter(known);
  const pending=valid(r.pending).filter(id=>known(id)&&!seen.includes(id)&&
    ['arrival','sale','bloom','kitchen','finale'].includes(lookup(id)!.trigger));
  // Earlier versions also marked unread side chapters as skipped on migration.
  const skipped=valid(r.skipped).filter(id=>known(id)&&!seen.includes(id)&&!pending.includes(id)&&
    ['arrival','sale','bloom','kitchen','finale'].includes(lookup(id)!.trigger));
  const index=r.cursor??0;
  const cursor=pending.length&&Number.isInteger(index)&&index>=0&&index<lookup(pending[0])!.lines.length?index:0;
  const cards=valid(r.cards).filter(id=>known(id)&&['festival','birthday','stars'].includes(lookup(id)!.trigger));
  const answers:Record<string,number>={};
  for(const c of stories){
    const answer=r.answers?.[c.storyId];
    if(known(c.storyId)&&promptFor(c)&&(answer===0||answer===1))answers[c.storyId]=answer;
  }
  const favorites=valid(r.favorites).filter(known);
  const letter=known('envelope')?cleanLetter(r.letter):'';
  const journal={favorites,letter,answers,cards,off:r.off===true,seen,pending,skipped,claimed,cursor};
  return unlock({...s,journal:journal.off?advance(journal,'off'):journal},true);
}
const cleanLetter=(s:unknown)=>typeof s==='string'?Array.from(s.replace(/\s+/g,' ').trim()).slice(0,120).join(''):'';
export type Choice={favorite:string}|{letter:string}|'join'|'next'|'skip'|'off'|'on'|{read:string}|{answer:string;index:number};
export function today(s:GameState){
  return stories.find(c=>(c.trigger==='birthday'||c.trigger==='festival')&&c.conditions(s))
    ??stories.find(c=>c.trigger==='stars'&&c.conditions(s));
}
export function advance(j:Journal,choice:Choice,event?:Chapter):Journal{
  if(choice==='join'){
    if(!event||!['birthday','festival','stars'].includes(event.trigger)||!j.claimed.includes(event.rewardId)||j.cards.includes(event.storyId))return j;
    return {...j,cards:[...j.cards,event.storyId]};
  }
  if(typeof choice==='object'){
    if('letter' in choice)return j.claimed.includes('stamp-envelope')?{...j,letter:cleanLetter(choice.letter)}:j;
    if('favorite' in choice){
      const id=choice.favorite;
      if(!j.claimed.includes(lookup(id)?.rewardId??''))return j;
      return {...j,favorites:j.favorites.includes(id)?j.favorites.filter(x=>x!==id):[...j.favorites,id]};
    }
    if('answer' in choice){
      const c=lookup(choice.answer);
      if(!c||!j.claimed.includes(c.rewardId)||!promptFor(c)||![0,1].includes(choice.index))return j;
      return {...j,answers:{...j.answers,[c.storyId]:choice.index}};
    }
    const id=choice.read;
    if(!j.claimed.includes(lookup(id)?.rewardId??'')||j.seen.includes(id))return j;
    return {...j,seen:[...j.seen,id],skipped:j.skipped.filter(x=>x!==id)};
  }
  if(choice==='off')return {...j,off:true,pending:[],cursor:0,skipped:j.skipped.concat(j.pending)};
  if(choice==='on')return {...j,off:false};
  const [id,...pending]=j.pending;
  if(!id)return j;
  if(choice==='next'&&j.cursor+1<lookup(id)!.lines.length)return {...j,cursor:j.cursor+1};
  return {...j,pending,cursor:0,...(choice==='skip'?{skipped:[...j.skipped,id]}:{seen:[...j.seen,id]})};
}
