export const parts={
  hair:['เปียคู่','ผมสั้น','บ๊อบ','แกละคู่'],
  hat:['หมวกฟาง','เบเรต์','หมวกไหมพรม','ถอดหมวก'],
  top:['เสื้อเอี๊ยม','เสื้อยืด','เสื้อปกโบ','เสื้อกั๊ก'],
  bottom:['ขายาว','ขาสั้น','กระโปรง'],
  shoes:['บูต','ผ้าใบ','รองเท้าคาด']
};
export const tones=['#ffe2c9','#ffcfac','#f6b68b','#d99666','#a46345','#713f30'];
export const skinNames=['งาช้าง','พีช','น้ำผึ้ง','คาราเมล','อบเชย','โกโก้'];
export const colors=['#653828','#282537','#bd6539','#ffc358','#fff1cd','#ed796d','#cf5590','#9875cb','#487bbb','#48aaa8','#719451','#94c5e9'];
export const names=['เกาลัด','หมึก','อิฐ','ทานตะวัน','ครีม','ปะการัง','กุหลาบ','ม่วงอ่อน','ยีนส์','มิ้นต์','มะกอก','ฟ้าใส'];
export type Part=keyof typeof parts;
export type Avatar={bodyId:'boy'|'girl';partIds:Record<Part,number>;paletteIds:Record<Part|'skin',number>};
export const starter:Avatar={bodyId:'girl',partIds:{hair:0,hat:0,top:0,bottom:0,shoes:0},
  paletteIds:{skin:1,hair:0,hat:3,top:4,bottom:8,shoes:2}};
export const keys=Object.keys(parts) as Part[];
export function normalizeAvatar(input?:Partial<Avatar>|null):Avatar{
  const id=(v:number|undefined,n:number,f:number)=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<n?v:f;
  const partIds={...starter.partIds},paletteIds={...starter.paletteIds};
  for(const k of keys){
    partIds[k]=id(input?.partIds?.[k],parts[k].length,partIds[k]);
    paletteIds[k]=id(input?.paletteIds?.[k],colors.length,paletteIds[k]);
  }
  paletteIds.skin=id(input?.paletteIds?.skin,tones.length,paletteIds.skin);
  return {bodyId:input?.bodyId==='boy'?'boy':'girl',partIds,paletteIds};
}
export function randomAvatar(){
  const a=normalizeAvatar(),pick=(n:number)=>Math.floor(Math.random()*n);
  a.bodyId=pick(2)?'girl':'boy';
  for(const k of keys){
    a.partIds[k]=pick(parts[k].length);
    a.paletteIds[k]=pick(colors.length);
  }
  a.paletteIds.skin=pick(tones.length);
  return a;
}
