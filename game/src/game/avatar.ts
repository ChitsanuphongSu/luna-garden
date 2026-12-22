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
export type Avatar={bodyId:'boy'|'girl';partIds:Record<Part,number>;paletteIds:Record<Part|'skin',number>};
export const starter:Avatar={bodyId:'girl',partIds:{hair:0,hat:0,top:0,bottom:0,shoes:0},
  paletteIds:{skin:1,hair:0,hat:3,top:4,bottom:8,shoes:2}};
export const starters:Record<Avatar['bodyId'],Avatar>={
  girl:starter,
  boy:{bodyId:'boy',partIds:{hair:1,hat:0,top:1,bottom:2,shoes:1},
    paletteIds:{skin:1,hair:0,hat:10,top:3,bottom:8,shoes:0}}
};
export function starterFor(bodyId:Avatar['bodyId'],skin=starters[bodyId].paletteIds.skin):Avatar{
  const base=starters[bodyId];
  return {bodyId,partIds:{...base.partIds},paletteIds:{...base.paletteIds,skin}};
}
export const keys=Object.keys(girlParts) as Part[];
export function normalizeAvatar(input?:Partial<Avatar>|null):Avatar{
  const id=(v:number|undefined,n:number,f:number)=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<n?v:f;
  const bodyId=input?.bodyId==='boy'?'boy':'girl';
  const {partIds,paletteIds}=starterFor(bodyId);
  const parts=wardrobe[bodyId];
  for(const k of keys){
    partIds[k]=id(input?.partIds?.[k],parts[k].length,partIds[k]);
    paletteIds[k]=id(input?.paletteIds?.[k],colors.length,paletteIds[k]);
  }
  paletteIds.skin=id(input?.paletteIds?.skin,tones.length,paletteIds.skin);
  return {bodyId,partIds,paletteIds};
}
export function randomAvatar(bodyId:Avatar['bodyId']=Math.random()<.5?'boy':'girl'){
  const a=starterFor(bodyId),parts=wardrobe[bodyId],pick=(n:number)=>Math.floor(Math.random()*n);
  for(const k of keys){
    a.partIds[k]=pick(parts[k].length);
    a.paletteIds[k]=pick(colors.length);
  }
  a.paletteIds.skin=pick(tones.length);
  return a;
}
