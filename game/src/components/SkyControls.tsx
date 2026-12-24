import {CloudRain,Cloud,Sun,Moon,Stars,RotateCcw,CloudSun} from 'lucide-react';
import type {Preview} from '../game/sky';

export function SkyControls({value,change,compact=false}:{value:Preview;compact?:boolean;change:(s:Preview)=>void}){
  const button='p-2.5 rounded-xl aria-pressed:bg-[#f4c778] cursor-pointer';
  return <div className="storybook-panel rounded-2xl flex p-1 shadow-md text-[#523925]" role="group" aria-label="จำลองแสงและอากาศ">
    {([['MORNING','เช้า',Sun],['NIGHT','ค่ำ',Moon]] as const).map(([time,label,Icon])=>
      <button key={time} title={'จำลอง'+label} aria-label={'จำลอง'+label} aria-pressed={value.time===time}
        className={button} onClick={()=>change({...value,time:value.time===time?undefined:time,
          weather:time==='MORNING'&&value.weather==='STARFALL'?'SUNNY':value.weather})}><Icon size={19}/></button>)}
    {([['SUNNY','ฟ้าใส',CloudSun],['CLOUDY','เมฆมาก',Cloud],['RAINY','ฝน',CloudRain],['STARFALL','ดาวตก',Stars]] as const).filter(([w])=>!compact||w==='RAINY').map(([weather,label,Icon])=>
      <button key={weather} title={'จำลอง'+label} aria-label={'จำลอง'+label} aria-pressed={value.weather===weather}
        className={button} onClick={()=>change({...value,weather:value.weather===weather?undefined:weather,
          time:weather==='STARFALL'&&value.weather!==weather?'NIGHT':value.time})}><Icon size={19}/></button>)}
    {!compact&&<button className={button} title="กลับไปใช้เวลาและอากาศจริง" aria-label="เลิกจำลอง" onClick={()=>change({})}><RotateCcw size={18}/></button>}
  </div>;
}
