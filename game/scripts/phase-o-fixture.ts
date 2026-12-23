// Synthetic only. Pipe to the isolated browser context, never a player slot.
import {createNewGameState} from '../src/game/engine';
import {starter} from '../src/game/avatar';
import {CROPS,DECORATIONS} from '../src/game/data';
import {position,commitLayout,invalid} from '../src/game/layout';
import {doors} from '../src/game/village';
let s=createNewGameState();
s.avatar={...starter,name:'มะลิ'};
s.lesson.status='skipped';
s.visited=doors.map(d=>d.id);
s.unlockedZones=4;
s.coins=5000;
s.tools={hoe:3,water:3,basket:3};
s.rewards.petTip=true;
s.weather='RAINY';
s.tomorrowWeather='STARFALL';
for(const p of Object.values(s.pets))p.owned=true;
for(const p of s.plots){
 const crop=CROPS[(p.index*7)%CROPS.length];
 Object.assign(p,{cropId:crop.id,growthDays:crop.growDays,tilled:true,watered:true});
}
s.ownedDecors=DECORATIONS.map(d=>d.id);
for(const d of DECORATIONS){
 outer:for(let z=0;z<8;z++)for(let x=0;x<10;x++){
   const next=[...s.placements,position(d.id,x,z)];
   if(!invalid(next,s.ownedDecors)){s=commitLayout(s,next);break outer}
 }
}
console.log(JSON.stringify(s));
