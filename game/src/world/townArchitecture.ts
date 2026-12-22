import {Batch,building,glow,bloom,lantern} from './models';
import {doors} from '../game/village';

const pi=Math.PI,beam='#894326',oak='#bc713f',ivory='#ffde9a',gold='#ffb231';
type Lot=(typeof doors)[number];
type House=Exclude<Lot['id'],'hall'|'garden'>;
// Rotation is around the front step. The door registry stays in world space.
type Style={turn:number;width:number;height:number;depth:number;door:string;plaster:string;chimney:number};
const fronts:Record<House,Style>={
  home: {turn:.31,width:.99,height:.93,depth:.95,door:'#25816b',plaster:'#ffdfac',chimney:1.28},
  glass:{turn:.27,width:.86,height:.98,depth:.93,door:'#82cfa9',plaster:'#ebffda',chimney:0},
  shop: {turn:-.32,width:1.1,height:.86,depth:.86,door:'#30875c',plaster:'#ffdb89',chimney:-1.31},
  library:{turn:-.22,width:1.03,height:1.01,depth:.97,door:'#9264b1',plaster:'#ffe1bf',chimney:0},
  may:  {turn:.39,width:.77,height:.72,depth:.79,door:'#439395',plaster:'#ffebb3',chimney:-1.33},
  ruang:{turn:.32,width:.85,height:.7,depth:.79,door:'#729a42',plaster:'#ffd685',chimney:0},
  rose: {turn:.34,width:.82,height:.86,depth:.78,door:'#be5955',plaster:'#ffe1ce',chimney:1.25},
  muang:{turn:.14,width:.94,height:.69,depth:.81,door:'#bf6d37',plaster:'#ffe8c6',chimney:-1.33},
  ton:  {turn:-.34,width:.78,height:.69,depth:.8,door:'#377a65',plaster:'#ffe3a9',chimney:1.33},
  saithan:{turn:-.37,width:.89,height:.8,depth:.82,door:'#408b91',plaster:'#ffd495',chimney:.99},
  win:  {turn:-.19,width:.85,height:.77,depth:.9,door:'#965229',plaster:'#ffdb90',chimney:-1.21},
};

function sideWindow(b:Batch,side:number,z:number,night:boolean){
  const x=side*2;
  b.add('arch',beam,x,1.22,z,.97,1.47,.16,0,0,pi/2);
  b.add('arch',night?'#ffc342':'#57989c',x+side*.09,1.22,z,.78,1.27,.07,0,0,pi/2,night?glow:undefined);
  b.add('block',oak,x+side*.14,1.22,z,.06,1.27,.07);
  b.add('block',oak,x+side*.14,1.24,z,.06,.07,.81);
  b.add('soft',ivory,x+side*.09,.54,z,.34,.13,1.1);
  if(night)b.light(x+side*.17,1.2,z,1.65);
}
function dormer(b:Batch,side:number,roof:string,night:boolean){
  const x=side*1.55;
  b.add('gable','#ffddb0',x,3.35,.33,.29,.36,1.25,0,0,side*pi/2);
  for(const i of [-1,1]){
    b.add('soft',beam,x,3.79,.33+i*.36,1.53,.18,1.07,0,i*.78);
    b.add('soft',roof,x,3.9,.33+i*.36,1.59,.16,1.09,0,i*.78);
  }
  b.add('arch',beam,side*2.21,3.34,.33,.75,1.04,.16,0,0,pi/2);
  b.add('arch',night?'#ffce55':'#669098',side*2.32,3.34,.33,.53,.81,.08,0,0,pi/2,night?glow:undefined);
  b.add('block',ivory,side*2.38,3.34,.33,.06,.065,.57);
  b.add('block',ivory,side*2.38,3.34,.33,.06,.82,.055);
  if(night)b.light(side*2.39,3.37,.33,1.64);
}
function planter(b:Batch,x:number,color:string){
  b.add('pot','#bc5735',x,.33,2.09,.58,.63,.56);
  b.add('tube','#ee9757',x,.55,2.09,.65,.12,.64);
  for(let k=0;k<8;k++){
    const a=k*2.4;
    b.add('bud','#59923a',x+.22*Math.cos(a),.76,2.09+.21*Math.sin(a),.39,.38,.39);
    bloom(b,x+.27*Math.cos(a),.93+.1*Math.sin(k),2.09+.29*Math.sin(a),k%3?color:'#fff5cc',.106);
  }
}
function crest(b:Batch,id:House,night:boolean){
  const y=2.85;
  if(id==='home'){
    b.add('crescent',gold,0,y,1.6,.42,.42,.51,.42,0,0,night?glow:undefined);
  }else if(id==='library'){
    for(const s of [-1,1]){
      b.add('soft',beam,.32*s,y,1.72,.74,.73,.13,.19*s);
      b.add('soft',ivory,.31*s,y+.04,1.82,.61,.62,.09,.19*s,0,0,night?glow:undefined);
      for(let j=-1;j<=1;j++)b.add('block',oak,.32*s,y+.06+j*.14,1.89,.41,.029,.03,.19*s);
    }
  }else if(id==='ruang'){
    b.add('ball',gold,0,y,1.67,.46,.44,.44);
    for(const s of [-1,1]){
      b.add('bud',ivory,.27*s,y+.14,1.63,.42,.23,.25,.64*s);
      b.add('block',beam,.096*s,y,1.89,.07,.37,.032);
    }
  }else if(id==='saithan'){
    b.add('soft','#47becd',0,y,1.67,.69,.36,.15);
    b.add('tip',gold,-.41,y,1.69,.42,.32,.28,-pi/2);
    b.add('ball',beam,.19,y+.04,1.77,.068,.068,.068);
  }else if(id==='may'){
    b.add('tube','#ed756d',0,y,1.74,.69,.13,.69,0,pi/2);
    for(const x of [-.09,.09])for(const h of [-.09,.09])b.add('ball',ivory,x,y+h,1.82,.09,.09,.09);
  }else if(id==='win'){
    for(const s of [-1,0,1])for(let j=0;j<4;j++)
      b.add('bud',gold,s*(.14+.04*j),y-.16+.12*j,1.68,.14,.22,.16,-s*.55);
  }else{
    b.add('soft',oak,0,y-.18,1.78,1.14,.14,.47);
    for(let j=-2;j<=2;j++)bloom(b,j*.19,y+.015,1.9,j%2?'#ff9973':'#fff4b6',.12);
  }
}
function shopfront(b:Batch,night:boolean){
  // A scalloped canvas above shallow produce crates flanks the open steps.
  for(let i=-2;i<=2;i++){
    const px=-1.57+i*.414;
    const c=i%2?'#fff6dc':'#f34940';
    b.add('soft',c,px,2.24,2.23,.427,.094,1.36,0,.4);
    b.add('soft',c,px,1.89,2.84,.427,.24,.11);
    b.add('tube',c,px,1.8,2.84,.416,.112,.416,0,pi/2);
  }
  for(const s of [-1,1])b.add('tube',beam,-1.57+s*.978,.99,2.72,.105,1.99,.105);
  for(let n=0;n<2;n++){
    const center=-1.13-n*.91;
    b.add('soft',beam,center,.45,2.53,.91,.67,.81);
    for(let j=0;j<3;j++){
      b.add('soft',oak,center,.27+j*.21,2.95,.91,.16,.07);
      for(let i=0;i<4;i++){
        const x=center+(i-1.5)*.215;
        b.add('ball',n?'#ec3223':'#ffb227',x,.83+j*.073,2.83-j*.26,.23,.25,.26);
        b.add('blade','#498132',x+.05,.99+j*.073,2.83-j*.26,.12,.13,.11,-.51);
      }
    }
    if(night)b.light(center,1.21,3,1.46,'#ff9a38');
  }
  b.add('soft',beam,-2.45,2.87,1.8,1.83,.15,.16);
  b.add('tube',beam,-2.97,2.54,1.8,.065,.65,.065);
  for(const [d,z,c] of [[1.15,1.8,beam],[.95,1.94,'#ffcf7a']] as const)
    b.add('tube',c,-2.97,2.05,z,d,.16,d,0,pi/2);
  for(const s of [-1,1])b.add('bud','#de3220',-2.97+.118*s,1.99,2.08,.41,.47,.22);
  b.add('blade','#207641',-2.88,2.29,2.07,.16,.31,.12,-.71);
  if(night)b.light(-2.97,2.1,2.23,1.35);
}
function observatory(b:Batch,night:boolean){
  const x=1.74;
  b.add('tube','#f9cd89',x,2.04,-.77,2.2,3.99,2.2);
  for(const y of [.26,2.98,3.85,4.12])b.add('tube',y===3.85?beam:gold,x,y,-.77,2.36,.14,2.36);
  b.add('round','#8766c9',x,4.06,-.77,2.23,2.27,2.23);
  for(let k=0;k<10;k++){
    const a=pi*k/5;
    for(let j=0;j<7;j++){
      const t=(j+.5)*pi/14,r=1.125*Math.cos(t);
      b.add('soft',ivory,x+r*Math.sin(a),4.06+1.14*Math.sin(t),-.77+r*Math.cos(a),.048,.276,.052,0,-t,a);
    }
    b.add('ball',gold,x+1.19*Math.sin(a),4.04,-.77+1.19*Math.cos(a),.115,.16,.115);
  }
  b.add('tip',gold,x,5.4,-.77,.25,.62,.25);
  for(let k=0;k<3;k++){
    const a=k*.98;
    for(const [r,w,c] of [[1.08,.48,beam],[1.13,.32,night?'#ffc259':'#8274b2']] as const)
      b.add('arch',c,x+r*Math.sin(a),3.45,-.77+r*Math.cos(a),w,.66,.095,0,0,a,night&&r>1.1?glow:undefined);
  }
  for(const [offset,length,r,c] of [[0,1.61,.38,gold],[.4,.15,.49,beam],[.78,.21,.57,gold],[.9,.03,.42,'#224665']] as const)
    b.add('tube',c,x+.84+offset*.85,4.81+offset*.52,-.21,r,length,r,-1.02);
}
export function townHouse(d:Lot,night:boolean){
  const id=d.id;
  if(id==='hall'||id==='garden')throw new Error('Use the open pavilion or arch');
  const style=fronts[id];
  const g=building(id!=='glass',night,undefined,{...style,roof:d.color,details:b=>{
    if(id==='glass'){
      for(const s of [-1,1])for(let i=-3;i<=3;i++)
        b.add('block','#fff3c6',s,2.77,i*.488,2.54,.072,.081,-s*.58);
      for(const s of [-1,1])lantern(b,s*.63,1.95,1.86,night);
      return;
    }
    for(const s of [-1,1]){
      sideWindow(b,s,-.58,night);sideWindow(b,s,.65,night);
      b.add('soft',oak,s*2.006,.36,0,.11,.26,3.1);
      b.add('block',beam,s*1.93,1.35,1.56,.135,2.02,.17);
      b.add('soft',oak,s*1.44,2.12,1.65,1.24,.118,.12);
      for(let j=0;j<3;j++)b.add('soft',s===1?oak:ivory,s*1.94,.35+j*.24,1.64,.29,.18,.11);
      if(id!=='shop' && !(id==='win' && s>0))planter(b,s*1.4,id==='library'?'#bd82fd':id==='rose'?'#ff4061':'#ffad6e');
    }
    crest(b,id,night);
    if(['may','ton','muang','saithan'].includes(id))dormer(b,style.turn>0?-1:1,d.color,night);
    if(id==='shop')shopfront(b,night);
    if(id==='library')observatory(b,night);
    if(id==='rose'||id==='muang'||id==='ruang'){
      for(const s of [-1,1])for(let j=0;j<19;j++){
        const a=s*(1.96-j*.074),y=1.14+j*.136;
        b.add('bud','#438039',a,y,1.94,.48,.48,.4);
        bloom(b,a,y,2.14,id==='rose'?'#ff4362':id==='muang'?'#c488fa':'#ffd64f',.169);
      }
    }
    if(night){
      b.light(0,1.89,2.17,2.24,'#ffac44');
      for(const s of [-1,1])b.light(1.37*s,.51,2.59,1.82,'#ff932b');
    }
  }});
  g.name=id;g.rotation.y=style.turn;
  g.scale.set(style.width,style.height,style.depth);
  const setback=2.19*style.depth;
  g.position.set(d.x-Math.sin(style.turn)*setback,0,d.z-Math.cos(style.turn)*setback);
  return g;
}
