import type {Recipe} from '../game/business';
import {Batch,glow} from './models';

export const stations=[
  {x:-2.5,name:'เตาต้ม',dish:'soup'},
  {x:0,name:'เตาอบ',dish:'cake'},
  {x:2.5,name:'โต๊ะแปรรูป',dish:'jam'}
] as const;

const stationFor:Record<Recipe,number>={soup:0,fish:0,cake:1,bread:1,jam:2,honey:2,flour:2};
export function workplace(recipe:Recipe){
  const station=stations[stationFor[recipe]];
  const stand={x:station.x-1,z:-1};
  return {station,stand,work:{x:station.x,z:-1.72}};
}

export function fitKitchen(b:Batch){
  const dark='#643639',oak='#9c5534',cream='#ffe4aa',gold='#f6a733';
  for(const x of [-2.5,2.5]){
    b.add('soft',oak,x,.57,-2.39,2.58,1,1.47);
    for(const side of [-1,1]){
      b.add('soft','#78a887',x+side*.6,.59,-1.64,1.08,.85,.1);
      b.add('soft','#92bc92',x+side*.6,.59,-1.58,.9,.65,.06);
      b.add('ball',gold,x+side*.25,.72,-1.52,.12,.12,.12);
    }
    b.add('soft',cream,x,1.1,-2.25,2.68,.15,1.6);
    for(let k=-3;k<=3;k++){
      b.add('soft',k%2?'#f3b767':'#ffefc6',x+k*.32,3.18,-2.89,.32,.23,.32);
      const dx=x+k*.29;
      b.add('tube',['#b04645','#e2902e','#669863'][(k+3)%3],dx,1.38,-2.72,.23,.39,.23);
      b.add('tube',cream,dx,1.59,-2.72,.25,.08,.25);
      b.add('soft',cream,dx,1.36,-2.6,.15,.14,.025);
    }
  }
  // Brick oven, dark recess, two rows of hot coals and copper hood.
  b.add('soft','#c46344',0,1.03,-2.56,2.4,2.07,1.54);
  b.add('soft',oak,0,2.65,-2.94,1.18,1.64,.76);
  for(let k=0;k<4;k++)b.add('soft','#ea9461',0,2.09+k*.19,-2.55,2.43-k*.33,.21,1.65-k*.2);
  b.add('arch',cream,0,1.27,-1.77,2.08,1.57,.12);
  b.add('arch','#4b2830',0,1.25,-1.69,1.74,1.27,.08);
  for(let k=-4;k<=4;k++){
    b.add('ball','#cc4121',k*.17,.85,-1.61,.26,.29,.18,0,0,0,glow);
    b.add('tip','#ffbe42',k*.17,.96,-1.59,.17,.36+.19*Math.cos(k*7),.11,0,0,0,glow);
  }
  b.add('soft',dark,0,1.11,-1.62,2,.12,.6);
  b.add('crescent','#ffe68b',0,2.99,-2.46,.38,.38,.36,.31,0,0,glow);
  for(const side of [-1,1]){
    const x=side*1.25;
    b.add('tube',oak,x,2.85,-2.76,.07,1.1,.07,0,0,1.57);
    for(let k=-1;k<=1;k++){
      b.add('tube',dark,x+k*.28,2.66,-2.76,.052,.39,.05);
      b.add('round',gold,x+k*.28,2.41,-2.76,.23,.32,.09);
    }
  }
  b.add('tube',dark,-2.5,1.21,-1.94,1.13,.1,1.04);
  b.add('soft','#cd8252',2.5,1.19,-1.97,1.72,.08,.85);
  for(const x of [-3.37,3.33]){
    b.add('pot',cream,x,1.43,-2.08,.56,.55,.55);
    for(let k=-1;k<=1;k++)b.add('bud','#65a552',x+k*.13,1.88,-2.08,.23,.73,.18,-k*.43);
  }
}
