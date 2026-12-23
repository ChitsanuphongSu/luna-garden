import type {Season} from '../game/types';
import {Batch,bloom,glow,lantern} from './models';

export const festivalColors:Record<Season,string[]>={
  SPRING:['#ff88af','#fff2ce','#ce507c'],SUMMER:['#45cbc5','#fff5ce','#3284ba'],
  AUTUMN:['#ffad42','#ffe6a0','#bd4836'],WINTER:['#99d6ff','#fff9ee','#9c82e4']
};

// Keep the celebration inside the existing fountain island and above the lanes.
export function decorate(b:Batch,season:Season,night:boolean,birthday:boolean,joined=false){
  const colors=festivalColors[season];
  const warm=night?glow:undefined;
  for(const side of [-1,1]){
    for(const x of [2.6,7.8]){
      const z=x===2.6?-1.95:2;
      b.add('tube','#9d5839',side*x,1.64,z,.09,3.28,.09);
      b.add('ball','#ffc959',side*x,3.32,z,.23,.25,.23,0,0,0,warm);
    }
    for(let i=0;i<20;i++){
      const t=i/19,x=side*(2.6+5.2*t),z=-1.95+3.95*t,y=3.2-.49*Math.sin(Math.PI*t);
      b.add('soft','#815037',x,y,z,.38,.036,.036,0,0,-side*.65);
      if(i%4===2)lantern(b,x,y-.25,z,night);
      else if(i%2===0)b.add('bud',colors[i%3],x,y-.17,z,.32,.4,.1,0,Math.PI,-side*.65);
    }
    for(const z of [-1.95,1.95]){
      const x=side*2.6;
      b.add('soft',colors[2],x+side*.39,1.41,z,.55,.82,.08);
      b.add('crescent','#fff5cf',x+side*.39,1.41,z+.055,.35,.35,.32,0,0,0,warm);
      b.add('soft','#955536',x+side*.34,1.85,z,.76,.068,.07);
      if(birthday)for(let j=0;j<3;j++){
        const dx=(j-1)*.29;
        b.add('tube','#fff4c8',x+dx/2,2.34,z,.019,1.32,.019,-dx);
        b.add('ball',colors[j],x+dx,2.86+(j%2)*.31,z,.43,.55,.43);
      }
    }
  }
  // The cake, supper and hearth stay within the island's collision radius.
  if(birthday||season==='AUTUMN'){
    b.add('tube','#ac6438',0,.62,1.22,.98,.17,.74);
    b.add('tube',birthday?'#fff5d8':'#ffb547',0,.86,1.22,.72,.34,.57);
    for(const x of [-.21,0,.21]){
      b.add('tube',birthday?'#fc6384':'#bc4929',x,1.11,1.24,.079,.21,.079);
      if(!joined&&birthday)b.add('bud','#ffca41',x,1.29,1.24,.105,.18,.11,0,0,0,glow);
    }
  }else if(season==='WINTER'){
    for(const x of [-.23,0,.23])b.add('bud','#ff9921',x,.96,1.31,.32,x?.57:.94,.39,-x,0,0,glow);
    b.light(0,1.2,1.42,2.4);
  }
  if(joined)for(let i=0;i<18;i++){
    const a=i*.92,r=1+i%3*.37;
    b.add('ball',colors[i%3],r*Math.cos(a),1.15+i*.088,r*Math.sin(a),.1,.12,.1,0,0,0,glow);
  }
  for(let i=0;i<20;i++){
    const a=i*Math.PI/10,x=1.36*Math.sin(a),z=1.36*Math.cos(a);
    b.add('ball',colors[i%3],x,.52,z,.48,.19,.39);
    if(i%2)b.add('ball','#fff590',x,.65,z,.1,.1,.1,0,0,0,glow);
    if(season==='SPRING')bloom(b,x,.73,z,colors[(i+1)%3],.18);
    if(season==='SUMMER'&&i%4===0){
      b.add('pot','#ae5934',x,.73,z,.49,.17,.26,0,0,a);
      b.add('bud','#fff0be',x,.99,z,.35,.43,.1,0,.31,a);
    }
    if(season==='AUTUMN'&&i%2===0){
      b.add('ball','#ef7d22',x,.81,z,.4,.35,.4);
      b.add('tube','#789544',x,1,z,.07,.13,.07,.3);
    }
    if(season==='WINTER')b.add('bud','#c8faff',x,.8,z,.22,.27+.4*(i%2),.24,0,0,a,warm);
  }
}
