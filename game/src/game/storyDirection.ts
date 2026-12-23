import {arcs} from './friendStories';
import type {Villager} from './village';
import type {Chapter,Speaker} from './stories';
export type Mood='bright'|'shy'|'curious'|'tender'|'startled';
type Reply=[string,string,Mood];
type Prompt={at:number;options:[Reply,Reply]};
const replies:Record<string,Prompt>={
  letter:{at:1,options:[
    ['ช่วยแกะซองเบา ๆ','ค่อย ๆ นะ… กระดาษกรอบนิดหน่อย แต่กลิ่นดินยังเหมือนเดิมเลย','tender'],
    ['ขอเทียบรอยเท้าหน่อย','เอ๊ะ! พอดีเป๊ะเลย ขอลองอีกข้างได้ไหม','startled']]},
  basket:{at:1,options:[
    ['แบ่งให้โมจิก่อน','ป้าว่าแล้วเชียว ดูสิ หูสองข้างกระดิกจนแป้งปลิวฟุ้งเลย','bright'],
    ['ชวนป้ากินด้วยกัน','ป้าไม่ได้นั่งกินขนมกับใครตอนร้านเปิดมานานแล้ว ขอบใจนะจ๊ะ','tender']]},
  moon:{at:1,options:[
    ['รอยนี้เป็นของใครนะ','โมจิจำฝนคืนนั้นได้ พอดินเปียก รอยเท้าก็เลยติดแน่นเลย','shy'],
    ['เก็บซองนี้ไว้ด้วยกันนะ','ตกลง ให้โมจิเฝ้าซอง ส่วนเธอเฝ้าดอกไม้ดีไหม','bright']]},
  doorstep:{at:2,options:[
    ['ตอนนั้นหนาวมากไหม','หนาวจนไม่ได้ยินเสียงฝนเลย ได้ยินแต่ฟันตัวเองกระทบกันกึก ๆ','shy'],
    ['ขอนั่งข้าง ๆ นะ','อื้ม… แบบนี้แหละ ตอนนั้นลูน่าก็นั่งข้างโมจิแบบนี้','tender']]},
  stitch:{at:2,options:[
    ['อยากได้ผืนใหม่ไหม','ขอผืนนี้นะ ตรงรอยปะนี่แหละ นุ่มที่สุดเลย','tender'],
    ['ขอดูฝีเข็มข้างในหน่อย','เห็นไหม มีหูกระต่ายด้วย! ข้างหนึ่งยาวกว่าอีกข้างนิดเดียว','bright']]},
  homecoming:{at:3,options:[
    ['เขียนว่า กลับมาแล้วนะ','งั้นโมจิจะเขียนตอบว่า ยินดีต้อนรับกลับบ้าน ทุกครั้งเลย','bright'],
    ['ประทับมือข้างรอยเท้า','มือเธอใหญ่จัง… พอวางคู่กันแล้ว เหมือนมีหลังคาให้หลบฝนเลย','tender']]}
};
export function promptFor(c:Chapter):Prompt|undefined{
  const pair=(at:number,[x,a,y,b]:string[]):Prompt=>({at,options:[[x,a,'bright'],[y,b,'tender']]});
  const [kind,id]=c.storyId.split('-');
  const arc=arcs[id as Villager];
  if(kind==='heart')return pair(2,arc.first);
  if(kind==='help')return pair(2,arc.help);
  if(kind==='promise')return pair(2,arc.promise);
  if(kind==='birthday')return pair(1,arc.birthday);
  switch(c.storyId){
    case 'festival-SPRING':return pair(1,['ลอยกลีบสีชมพู','กลีบของเธอวนมาหาฉันพอดีเลยค่ะ','ร้อยพวงมาลัย','ปลายสองข้างมาจบที่มือเราพอดี']);
    case 'festival-SUMMER':return pair(1,['เป่าลมพร้อมกัน','เรือใบจิ๋วแซงทุกลำเลย','ส่งเรือไปหาคนริมฝั่ง','เขาโบกมือรับเราแล้ว']);
    case 'festival-AUTUMN':return pair(1,['ผูกโบสองรวงด้วยกัน','ดูสิ ปลายรวงโค้งเข้าหากันแล้ว','แบ่งขนมให้เพื่อน','ผมจะช่วยยกถาดฟักทองไปให้']);
    case 'festival-WINTER':return pair(1,['พันหูโมจิก่อน','อุ่นจนแก้มแดงแล้ว','เว้นปลายผ้าไว้ให้คนมาช้า','ฉันจะนั่งรอเขากับเธอ']);
    case 'stars':return pair(1,['ลองปลูกดาวสักดวง','ผมจะหาแปลงที่เห็นฟ้าชัดที่สุดให้','ขอพรด้วยกัน','ผมขอให้สวนนี้มีแสงเล็ก ๆ ทุกคืน']);
    case 'table':return pair(2,['ป้านั่งข้างหน้าต่างนะ','ป้าจะเลื่อนจานขนมไว้ตรงกลาง','ขอเก้าอี้เพิ่มอีกตัว','ได้เลยจ้ะ ที่นี่ยินดีต้อนรับทุกคน']);
    case 'envelope':return pair(3,['ขอรอยเท้าสองข้างเลย','แปะ แปะ! เหมือนเราเดินไปส่งเขาด้วยกันเลย','ให้โมจิลงชื่อก่อนนะ','งั้นขอเว้นที่ข้าง ๆ ไว้ให้มือเธอเหมือนเดิมนะ']);
  }
  return replies[c.storyId];
}
const cues:Record<string,Mood[]>={
  letter:['startled','curious','tender','shy','bright'],
  basket:['curious','bright','shy','bright'],
  moon:['curious','startled','tender','tender','bright'],
  doorstep:['curious','tender','shy','tender','bright'],
  stitch:['shy','curious','bright','tender','shy'],
  homecoming:['shy','curious','tender','curious','bright','tender']
};
export function moodFor(c:Chapter,i:number):Mood{
  return cues[c.storyId]?.[i]??(i===0?'curious':i===c.lines.length-1?'bright':'tender');
}
export type Shot={avatar:import('./avatar').Avatar|null;venue:string;speaker:Speaker;partner:Exclude<Speaker,'mochi'>;mood:Mood;beat:string;night:boolean};
