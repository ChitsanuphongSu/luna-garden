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
  if(c.trigger==='heart')return {at:2,options:[
    ['ขอบคุณที่เล่าให้ฟังนะ','ดีใจจังที่ได้เล่าให้เธอฟัง วันหน้าเล่าเรื่องของเธอให้ฟังบ้างนะ','bright'],
    ['นั่งอยู่ด้วยกันอีกสักพัก','อื้ม… ไม่ต้องรีบหรอก วันนี้ลมกำลังสบายเลย','tender']]};
  if(c.trigger==='birthday')return {at:1,options:[
    ['ขอให้ปีนี้มีเวลาพักเยอะ ๆ','ถ้าอย่างนั้น ขอเริ่มด้วยการนั่งฟังเสียงน้ำพุกับเธอเลยนะ','tender'],
    ['มาถ่ายรูปหมู่กันเถอะ','เดี๋ยว ๆ ให้โมจิขึ้นมายืนข้างหน้าก่อน ไม่งั้นเห็นแต่ปลายหูแน่เลย','bright']]};
  if(c.trigger==='festival')return {at:1,options:[
    ['ขอให้เราเจอกันตรงนี้ทุกปี','ปีหน้า ถ้าเธอมาไม่ทัน เราจะเว้นที่ข้างน้ำพุไว้ให้เหมือนเดิม','tender'],
    ['ชวนทุกคนมาร้องเพลง','งั้นให้โมจินับจังหวะนะ หนึ่ง สอง… อ้าว เริ่มร้องไปแล้วเหรอ','bright']]};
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
export type Shot={speaker:Speaker;partner:Exclude<Speaker,'mochi'>;mood:Mood;beat:string;night:boolean};
