import {ModelView} from './ModelView';
import {CROP_MAP} from '../game/data';
import type {WeatherType} from '../game/types';

type CropProps={cropId:string;size?:number;stage?:number;silhouette?:boolean;className?:string};
export function CropIllustration({cropId,size=56,stage=3,silhouette,className=''}:CropProps){
  const crop=CROP_MAP[cropId];
  return crop?<ModelView kind="crop" silhouette={silhouette} id={cropId} size={size} stage={stage}
    className={className+(silhouette?' brightness-0 opacity-60':'')}
    label={silhouette?'พืชที่ยังไม่ค้นพบ':crop.nameTh}/>:null;
}

export function GrowthStageArt({cropId,growthDays,growDays}:{cropId:string;growthDays:number;growDays:number;quality:'normal'|'golden'}){
  return <CropIllustration cropId={cropId} stage={Math.min(3,Math.ceil(3*growthDays/Math.max(1,growDays)))}/>;
}

export function PetSprite({petId,size=54,sleeping}:{petId:'mochi'|'pangpond'|'marmalade';size?:number;sleeping?:boolean}){
  return <ModelView kind="pet" id={petId} size={size} night={!!sleeping}
    label={{mochi:'โมจิ',pangpond:'ปังปอนด์',marmalade:'มาร์มาเลด'}[petId]}/>;
}
export function DecorSprite({decorId,size=48,isNight=false}:{decorId:string;size?:number;isNight?:boolean}){
  return <ModelView kind="decor" id={decorId} size={size} night={isNight}/>;
}
export function CustomerAvatar({avatarKey,size=44}:{avatarKey:'grandma'|'bear'|'duck'|'uncle'|'pip';size?:number}){
  return <ModelView kind="customer" id={avatarKey} size={size}/>;
}
export function WeatherIcon({weather,size=26}:{weather:WeatherType;size?:number}){
  return <ModelView kind="weather" id={weather} size={size}/>;
}
