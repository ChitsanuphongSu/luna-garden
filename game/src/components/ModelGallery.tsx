import {useState} from 'react';
import {ModelView} from './ModelView';
import {CROPS,PETS} from '../game/data';
import {recipeIds,recipes} from '../game/business';
import {residents} from '../game/residents';
import {ids} from '../game/village';
import {slots,extras} from '../game/avatar';
import type {Subject} from '../world/miniatures';

type Entry=[string,Subject];
function Turntable({entry:[name,subject]}:{entry:Entry}){
  const [step,turn]=useState(0);
  return <button type="button" aria-label={'หมุนดู '+name} onClick={()=>turn((step+1)%8)}
    className="grid place-items-center p-2 bg-white rounded-2xl shadow-sm text-center text-sm hover:bg-amber-50 cursor-pointer">
    <ModelView {...subject} angle={step*Math.PI/4} size={92}/><span>{name}</span>
  </button>;
}
function shelf(title:string,list:Entry[]){
  return <section className="mb-8">
    <h2 className="mb-3 font-bold text-lg">{title}</h2>
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-10">
      {list.map(entry=><Turntable key={entry[0]} entry={entry}/>)}
    </div>
  </section>;
}
export function ModelGallery(){
  return <main className="min-h-dvh bg-[#f8f2e4] text-[#553a29]">
    <div className="max-w-7xl mx-auto p-5">
      <header className="flex justify-between items-center mb-5">
        <h1 className="text-2xl font-bold">สวนผักลูน่า · ห้องชมโมเดล</h1>
        <a className="rounded-full bg-[#527950] px-4 py-2 text-white" href="./">กลับเข้าเกม</a>
      </header>
      <p className="mb-4">แตะโมเดลเพื่อหมุนดูทีละ 45°</p>
      {shelf('เพื่อนในสวน',PETS.map(p=>[p.nameTh,{kind:'pet',id:p.id}]))}
      {shelf('พืชพื้นฐาน',CROPS.filter(c=>!c.isHybrid).map(c=>[c.nameTh,{kind:'crop',id:c.id}]))}
      {shelf('พืชผสม',CROPS.filter(c=>c.isHybrid).map(c=>[c.nameTh,{kind:'crop',id:c.id}]))}
      {shelf('ชาวบ้าน',ids.map(id=>[residents[id][0],{kind:'portrait',avatar:residents[id][3],close:true}]))}
      {shelf('ลูกค้า',Object.entries({grandma:'คุณยายมิ้นต์',bear:'เชฟหมีบราวน์',duck:'น้องเป็ดลิลลี่',uncle:'คุณลุงโอลีฟ',pip:'หนูน้อยพิพ'}).map(([id,name])=>[name,{kind:'customer',id}]))}
      {shelf('ครัวริมห้วย',recipeIds.map(id=>[recipes[id].name,{kind:'food',id}]))}
      {shelf('สถานที่',[['สะพาน',{kind:'food',id:'bridge'}],['แผงขาย',{kind:'food',id:'stall'}],
        ['เรือนกระจก',{kind:'greenhouse'}],['บ้าน',{kind:'cottage'}]])}
      {shelf('เครื่องประดับ',slots.flatMap(slot=>([1,2] as const).map((style):Entry=>
        [extras[slot].styles[style-1],{kind:'charm',items:{[slot]:{style,color:extras[slot].color}}}])))}
      <nav className="flex gap-5"><a href="?gallery=1">ดูระยะการเติบโต</a><a href="?gallery=decor">ดูของตกแต่ง</a></nav>
    </div>
  </main>;
}
