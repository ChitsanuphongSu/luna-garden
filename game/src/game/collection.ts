import type {CropDef,Season} from './types';

type Swatch=[string,string,string];
type Plant=[string,string,string,Season,number,number,number,Swatch,string];
const plants:Plant[]=[
 ['pea','ถั่วลันเตา','Garden Pea','SPRING',2,12,28,['85bd40','4a8a32','e5ff94'],'ฝักอ่อนซ่อนเม็ดกลมกรอบหวาน'],
 ['cucumber','แตงกวา','Cucumber','SPRING',3,17,53,['489354','215d43','c0ed88'],'เถาเลื้อยให้ผลเย็นฉ่ำแต้มจุดสีอ่อน'],
 ['lavender','ลาเวนเดอร์','Lavender','SPRING',4,24,84,['a683ec','634baf','efcbff'],'ช่อม่วงหอมอ่อน ๆ ที่ฝูงผึ้งชื่นชอบ'],
 ['watermelon','แตงโม','Watermelon','SUMMER',5,34,124,['79bb52','236740','ffa1a0'],'เปลือกลายริ้วซ่อนเนื้อหวานสีแดง'],
 ['sunflower','ทานตะวัน','Sunflower','SUMMER',4,23,83,['ffcd40','794128','ffef88'],'ดอกใหญ่หันตามแสงแดดยามเช้า'],
 ['chili','พริก','Chili','SUMMER',3,16,52,['f44937','b52832','ffab57'],'ผลเล็กปลายเรียวให้รสเผ็ดร้อน'],
 ['eggplant','มะเขือม่วง','Eggplant','AUTUMN',3,18,54,['8750a3','502c77','d9aef5'],'ผลม่วงทรงหยดน้ำมันวาวใต้ขั้วเขียว'],
 ['shiitake','เห็ดหอม','Shiitake','AUTUMN',4,26,86,['b57142','773c30','ffe1ad'],'หมวกสีน้ำตาลหอมกลิ่นป่าหลังฝน'],
 ['broccoli','บรอกโคลี','Broccoli','WINTER',3,16,52,['499d52','236b51','aada78'],'ช่อเขียวแตกแขนงเป็นพุ่มแน่น'],
 ['garlic','กระเทียม','Garlic','WINTER',4,24,84,['fff3d8','dbb3c4','ffffff'],'กลีบอวบในเปลือกบางราวกระดาษ']
];
const crosses:[string,string,string,string,string,Swatch,string][]=[
 ['pearl_pea','ถั่วไข่มุก','Pearl Pea','pea','snow_turnip',['81e0cd','479ea6','fffaf1'],'เม็ดกลมในฝักใสรับไอเย็นจากหัวผักกาดหิมะ'],
 ['jade_melon','แตงหยก','Jade Melon','cucumber','watermelon',['42cc99','146957','c2ffdd'],'แตงผลยาวพบแตงลายริ้ว ผลึกเขียวจึงงอกงาม'],
 ['star_lavender','ลาเวนเดอร์ดาว','Star Lavender','lavender','winter_berry',['9462dc','5941a1','ffe99c'],'ช่อหอมสีม่วงพบเบอร์รีท่ามกลางหิมะ'],
 ['solar_corn','ตะวันทอง','Golden Sun','sunflower','corn',['ffae27','c27526','fff387'],'ดอกไม้ตามแสงล้อมรอบฝักเมล็ดทอง'],
 ['comet_chili','พริกดาวตก','Comet Chili','chili','tomato',['ff6235','d03253','ffef69'],'ผลแดงเผ็ดร้อนกับผลแดงกลมฉ่ำลากหางผ่านฟ้า'],
 ['dusk_lantern','โคมราตรี','Dusk Lantern','eggplant','pumpkin',['a765db','67389c','ffda70'],'หยดน้ำสีม่วงรวมกับผลสีส้มที่ใช้แกะโคม'],
 ['cloud_cap','เห็ดเมฆ','Cloud Cap','shiitake','garlic',['fff2ed','ba9fe4','fffbd5'],'หมวกหอมจากป่าพบหัวฉุนหลายกลีบ กลายเป็นเมฆปุย'],
 ['tiny_forest','ป่าจิ๋ว','Tiny Forest','broccoli','cabbage',['54bd8c','16695c','d0f686'],'พุ่มเขียวกับใบห่อกลมสร้างป่าเล็กซ้อนชั้น']
];
function palette([primary,secondary,accent]:Swatch){
 return {primary:'#'+primary,secondary:'#'+secondary,accent:'#'+accent,leaf:'#649448'};
}
export function expand(original:Omit<CropDef,'modelId'|'rarity'|'unlockRule'>[]):CropDef[]{
 const list:CropDef[]=original.map(c=>({...c,modelId:c.id,rarity:c.isHybrid?'rare':'common',unlockRule:c.isHybrid?'discovery':'shop'}));
 for(const [id,nameTh,nameEn,season,growDays,seedPrice,sellPrice,colors,description] of plants){
   list.push({id,nameTh,nameEn,modelId:id,rarity:growDays>=4?'uncommon':'common',unlockRule:'shop',
     growDays,seedPrice,sellPrice,description,isHybrid:false,seasons:[season],palette:palette(colors)});
 }
 for(const [id,nameTh,nameEn,a,b,colors,riddle] of crosses){
   const [left,right]=[a,b].map(k=>list.find(c=>c.id===k)!);
   const sellPrice=Math.round((left.sellPrice+right.sellPrice)*1.3/5)*5;
   list.push({id,nameTh,nameEn,modelId:id,rarity:sellPrice>=220?'legendary':'rare',unlockRule:'discovery',
     growDays:Math.max(left.growDays,right.growDays)+1,sellPrice,seedPrice:Math.round(sellPrice*.35),
     parents:[a,b],riddle,description:riddle,isHybrid:true,seasons:['SPRING','SUMMER','AUTUMN','WINTER'],palette:palette(colors)});
 }
 return list;
}
export const newModels=new Set([...plants,...crosses].map(row=>row[0]));
