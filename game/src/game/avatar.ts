const girlParts={
  hair:['เปียคู่','ผมสั้น','บ๊อบ','แกละคู่'],
  hat:['หมวกฟาง','เบเรต์','หมวกไหมพรม','ถอดหมวก'],
  top:['เสื้อเอี๊ยม','เสื้อยืด','เสื้อปกโบ','เสื้อกั๊ก'],
  bottom:['ขายาว','ขาสั้น','กระโปรง'],
  shoes:['บูต','ผ้าใบ','รองเท้าคาด']
};
// Numeric IDs are local to each body. Keep the v3 slot order stable.
export const wardrobe={girl:girlParts,boy:{
  hair:['ผมยุ่ง','แสกข้าง','หัวเห็ด','หยักศก'],
  hat:['แก๊ปใบไม้','นักสำรวจ','หมวกถัก','ถอดหมวก'],
  top:['เอี๊ยมช่าง','เสื้อลายริ้ว','เชิ้ตคอปก','แจ็กเก็ต'],
  bottom:['ยีนส์พับขา','เบอร์มิวดา','คาร์โก้'],
  shoes:['บูตเดินป่า','ผ้าใบหุ้มข้อ','สวมลำลอง']
}};
export const tones=['#ffe2c9','#ffcfac','#f6b68b','#d99666','#a46345','#713f30'];
export const skinNames=['งาช้าง','พีช','น้ำผึ้ง','คาราเมล','อบเชย','โกโก้'];
export const colors=['#653828','#282537','#bd6539','#ffc358','#fff1cd','#ed796d','#cf5590','#9875cb','#487bbb','#48aaa8','#719451','#94c5e9'];
export const names=['เกาลัด','หมึก','อิฐ','ทานตะวัน','ครีม','ปะการัง','กุหลาบ','ม่วงอ่อน','ยีนส์','มิ้นต์','มะกอก','ฟ้าใส'];
export type Part=keyof typeof girlParts;
export const faceStyles={
  eyes:['ตากลม','ตาใส','ตาเรียว'],
  brows:['โค้งนุ่ม','คิ้วตรง','มุ่งมั่น'],
  mouth:['ยิ้มกว้าง','ยิ้มละไม','ปากจิ๋ว'],
  cheeks:['พีชใส','ชมพู','กระเล็ก','ธรรมชาติ']
};
export const irisColors=['#743d27','#3f3041','#328671','#3875a4','#9160ad','#d98b27'];
export const irisNames=['ตาเกาลัด','ตาอัญชันเข้ม','ตาหยก','ตาทะเล','ตาลาเวนเดอร์','ตาน้ำผึ้ง'];
export type FacePart=keyof typeof faceStyles;
export type FaceIds=Record<FacePart|'iris',number>;
export const defaultFace:FaceIds={eyes:0,brows:0,mouth:0,cheeks:0,iris:0};
export const faceKeys=Object.keys(faceStyles) as FacePart[];
export const extras={
  glasses:{label:'แว่นตา',styles:['กรอบกลม','กรอบรี'],color:0},
  clip:{label:'กิ๊บติดผม',styles:['เดซี่','โบจิ๋ว'],color:4},
  scarf:{label:'ผ้าพันคอ',styles:['ผูกข้าง','ลายริ้ว'],color:5},
  bag:{label:'กระเป๋า',styles:['ย่ามหนัง','กระเป๋าจันทร์'],color:2}
};
export type Slot=keyof typeof extras;
export type Accessories=Partial<Record<Slot,{style:1|2;color:number}>>;
export const slots=Object.keys(extras) as Slot[];
export const nameLimit=16;
const splitter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('th',{granularity:'grapheme'}):null;
export function nameInfo(raw:unknown){
  const text=typeof raw==='string'?raw.slice(0,256).normalize('NFC')
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'')
    .trim().replace(/\s+/gu,' '):'';
  const units=splitter?Array.from(splitter.segment(text),s=>s.segment):Array.from(text);
  const name=units.slice(0,nameLimit).join('');
  return {name:/[\p{L}\p{N}\p{S}]/u.test(name)?name:'',length:units.length};
}
export function cleanExtras(value?:Accessories):Accessories{
  const safe:Accessories={};
  for(const slot of slots){
    const item=value?.[slot];
    if(item&&(item.style===1||item.style===2)){
      const color=Number.isInteger(item.color)&&item.color>=0&&item.color<colors.length?item.color:extras[slot].color;
      safe[slot]={style:item.style,color};
    }
  }
  return safe;
}
export type Avatar={name?:string;accessories?:Accessories;faceIds:FaceIds;bodyId:'boy'|'girl';partIds:Record<Part,number>;paletteIds:Record<Part|'skin',number>};
export const starter:Avatar={faceIds:defaultFace,bodyId:'girl',partIds:{hair:0,hat:0,top:0,bottom:0,shoes:0},
  paletteIds:{skin:1,hair:0,hat:3,top:4,bottom:8,shoes:2}};
export const starters:Record<Avatar['bodyId'],Avatar>={
  girl:starter,
  boy:{faceIds:{...defaultFace,brows:1},bodyId:'boy',partIds:{hair:1,hat:0,top:1,bottom:2,shoes:1},
    paletteIds:{skin:1,hair:0,hat:10,top:3,bottom:8,shoes:0}}
};
export function starterFor(bodyId:Avatar['bodyId'],skin=starters[bodyId].paletteIds.skin):Avatar{
  const base=starters[bodyId];
  return {bodyId,faceIds:{...base.faceIds},partIds:{...base.partIds},paletteIds:{...base.paletteIds,skin}};
}
export const keys=Object.keys(girlParts) as Part[];
export function normalizeAvatar(input?:Partial<Avatar>|null):Avatar{
  const id=(v:number|undefined,n:number,f:number)=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<n?v:f;
  const bodyId=input?.bodyId==='boy'?'boy':'girl';
  const {faceIds,partIds,paletteIds}=starterFor(bodyId);
  const parts=wardrobe[bodyId];
  for(const k of keys){
    partIds[k]=id(input?.partIds?.[k],parts[k].length,partIds[k]);
    paletteIds[k]=id(input?.paletteIds?.[k],colors.length,paletteIds[k]);
  }
  paletteIds.skin=id(input?.paletteIds?.skin,tones.length,paletteIds.skin);
  for(const k of faceKeys)faceIds[k]=id(input?.faceIds?.[k],faceStyles[k].length,faceIds[k]);
  faceIds.iris=id(input?.faceIds?.iris,irisColors.length,faceIds.iris);
  const name=nameInfo(input?.name).name,accessories=cleanExtras(input?.accessories);
  return {bodyId,partIds,paletteIds,faceIds,...(name&&{name}),...(Object.keys(accessories).length?{accessories}:{})};
}
export function randomAvatar(bodyId:Avatar['bodyId']=Math.random()<.5?'boy':'girl'){
  const a=starterFor(bodyId),parts=wardrobe[bodyId],pick=(n:number)=>Math.floor(Math.random()*n);
  for(const k of keys){
    a.partIds[k]=pick(parts[k].length);
    a.paletteIds[k]=pick(colors.length);
  }
  for(const k of faceKeys)a.faceIds[k]=pick(faceStyles[k].length);
  a.faceIds.iris=pick(irisColors.length);
  a.paletteIds.skin=pick(tones.length);
  return a;
}
