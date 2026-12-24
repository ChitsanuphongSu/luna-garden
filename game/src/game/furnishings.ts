import type {DecorDef} from './types';

export const collections=['สวนผักลูน่า','คาเฟ่กระต่าย','คืนพระจันทร์','แคมป์สน','โรงช่าง','ของขวัญชาวบ้าน'];
type Entry=[string,string,number,number,string,number?];
const catalog:Entry[]=[
 ['tea','โต๊ะชาน้ำผึ้ง',260,1,'🫖'],['bunny_seat','เก้าอี้หูกระต่าย',140,1,'🐰'],
 ['dessert','รถขนมหวาน',650,1,'🧁',2],['cake','ป้ายเค้ก',90,1,'🍰'],
 ['rug','พรมตาราง',120,1,'🧇',2],['berry_pot','กระถางสตรอว์เบอร์รี',100,1,'🍓'],
 ['umbrella','ร่มกลีบดอก',320,1,'🌸'],['swing','ชิงช้าครีม',720,1,'🎀',2],
 ['moon_seat','ม้านั่งจันทร์',340,2,'🌙',2],['star_light','โคมดาว',160,2,'⭐'],
 ['lotus','บ่อบัว',450,2,'🪷',2],['wisteria','ซุ้มวิสทีเรีย',830,2,'🪻',2],
 ['mushroom','บ้านเห็ด',590,2,'🍄'],['pinwheel','กังหันดาว',130,2,'🌟'],
 ['cat_mail','ตู้จดหมายแมว',240,2,'💌'],['cloud','น้ำพุเมฆ',880,2,'☁️',2],
 ['tent','เต็นท์สน',620,3,'⛺',2],['camp_light','ตะเกียงสนาม',150,3,'🏮'],
 ['campfire','กองไฟหิน',300,3,'🔥'],['log','ม้านั่งซุง',230,3,'🪵',2],
 ['bench','โต๊ะช่าง',440,4,'🔨',2],['windmill','กังหันลมไม้',750,4,'🌬️'],
 ['cart','รถเข็นเหล็ก',280,4,'🛞'],['wall','แนวกำแพงหิน',170,4,'🧱',2],
 ['ribbon','ริบบิ้นย้อมสีของเมย์',0,5,'🎀'],['basket','ตะกร้าหวายสายธาร',0,5,'🧺']
];
export const keepsakes:Record<string,[string,string]>={
 may:['หลอดด้ายเมย์','🧵'],ruang:['รังผึ้งรวง','🍯'],rose:['แจกันโรส','🌹'],muang:['หม้อซุปยายม่วง','🍲'],
 ton:['กล้าพันธุ์ต้น','🌱'],saithan:['ปลาน้อยสายธาร','🐟'],win:['รวงข้าววิน','🌾'],shopkeeper:['ป้ายจันทร์ลูน่า','🌜']
};
for(const [key,[name,icon]] of Object.entries(keepsakes))catalog.push(['friend_'+key,name,0,5,icon]);
export const extras:DecorDef[]=catalog.map(([id,nameTh,price,collection,icon,width=1])=>({
 id,nameTh,price,collection,icon,width,buffTh:price?'ประดับสวน · ไม่มีโบนัสสะสม':'ของที่ระลึก · รับจากชาวบ้าน',slotIndex:-1
}));
export const newDecorIds=new Set(extras.map(d=>d.id));
