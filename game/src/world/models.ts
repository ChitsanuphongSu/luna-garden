import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { PlotTile } from '../game/types';
import { CROP_MAP } from '../game/data';
import { getEffectiveGrowDays } from '../game/engine';

const moon = new T.Shape();
moon.absarc(0,0,1,Math.PI/3,Math.PI*5/3,false);
moon.absarc(.68,0,Math.hypot(.18,Math.sqrt(.75)),Math.atan2(-Math.sqrt(.75),-.18),Math.atan2(Math.sqrt(.75),-.18),true);
const forms = {
  block: new T.BoxGeometry(), soft: new RoundedBoxGeometry(1,1,1,1,.13),
  ball: new T.DodecahedronGeometry(.5,0), round:new T.SphereGeometry(.5,16,12),
  pot:new T.CylinderGeometry(.5,.36,1,10), tube:new T.CylinderGeometry(.5,.5,1,16),
  tip:new T.ConeGeometry(.5,1,8), crescent:new T.ExtrudeGeometry(moon,{depth:.18,bevelSize:.05,bevelThickness:.04,bevelSegments:2}),
};
type Form=keyof typeof forms;
const wood='#965338', cream='#ffdea0', mint='#94d8b3', gold='#ffb22d', green='#588738';
const matte=new T.MeshStandardMaterial({roughness:1,flatShading:true});
const smooth=new T.MeshStandardMaterial({roughness:.88});
const glow=new T.MeshBasicMaterial();
const glass=new T.MeshStandardMaterial({transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide});
const pi=Math.PI;

// Group repeated shapes by geometry and material, keeping individual instance colours.
class Batch {
  parts=new Map<string,{shape:Form,material:T.Material,items:[T.Matrix4,string][]}>();
  add(shape:Form,color:string,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0,ry=0,material:T.Material=shape==='round'?smooth:matte){
    const key=shape+material.id;
    if(!this.parts.has(key)) this.parts.set(key,{shape,material,items:[]});
    const rotation=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
    this.parts.get(key)!.items.push([new T.Matrix4().compose(new T.Vector3(x,y,z),rotation,new T.Vector3(w,h,d)),color]);
  }
  build(){
    const group=new T.Group();
    for(const {shape,material,items} of this.parts.values()){
      const mesh=new T.InstancedMesh(forms[shape],material,items.length);
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))});
      mesh.castShadow=mesh.receiveShadow=material!==glass && material!==glow;
      group.add(mesh);
    }
    return group;
  }
}
export function release(group:T.Group){
  group.children.forEach(m=>{if(m instanceof T.InstancedMesh)m.dispose()});
}
function flower(b:Batch,x:number,y:number,z:number,c:string,r=.1){
  b.add('tube',green,x,y/2,z,.028,y,.028);
  for(let i=0;i<5;i++){
    const a=i*2*pi/5;
    b.add('ball',c,x+r*Math.cos(a),y+r*.75*Math.sin(a),z-r*.55*Math.sin(a),r*1.55,r*1.55,r*1.55);
  }
  b.add('ball',gold,x,y+.035,z+.045,r*1.25,r*1.25,r*1.25);
}

export function building(house:boolean,night:boolean){
  const b=new Batch(), beam=house?wood:mint;
  const light=night?'#ffbe55':'#6baca3';
  b.add('soft','#b68d73',0,.13,0,4.05,.29,3.1);
  if(house){
    b.add('soft','#ffe3ab',0,1.24,0,3.92,2.32,2.98);
    b.add('block','#ffe3ab',0,2.16,0,2.68,2.68,2.92,pi/4);
    b.add('block','#bb704e',1.22,3.5,-.45,.56,1.8,.56);
    b.add('soft','#ffe1b1',1.22,4.39,-.45,.72,.24,.72);
    b.add('block','#563842',1.22,4.515,-.45,.4,.02,.4);
    for(let i=-1;i<=1;i+=2){
      b.add('soft',wood,i*1.13,3.11,0,3.08,.27,3.68,-i*.72);
      for(let j=0;j<5;j++)for(let k=0;k<6;k++){
        b.add('soft',['#f98659','#ed6a45','#ffa069'][(j+k*k)%3],i*(.25+j*.49),4.15-j*.43+.028*k,-1.6+k*.63,.87,.26,.69,-i*(.81-j*.065));
      }
      b.add('soft',wood,i*1.83,1.18,1.48,.17,2.25,.18);
      b.add('soft',cream,i*1.28,1.25,1.54,.94,1.1,.15);
      b.add('soft',light,i*1.28,1.25,1.63,.76,.94,.06,0,0,0,night?glow:matte);
      b.add('block',wood,i*1.28,1.25,1.68,.055,.96,.06);
      b.add('block',wood,i*1.28,1.25,1.68,.8,.06,.06);
      b.add('soft','#c27043',i*1.28,.71,1.76,1,.28,.47);
      for(let k=-2;k<=2;k++) b.add('ball',k%2?'#ff8096':'#fff5aa',i*1.28+k*.17,.94+.06*Math.cos(k),1.8,.24,.28,.26);
    }
    for(const [d,z,c] of [[1.42,1.54,wood],[1.15,1.63,'#388a75']] as const){
      b.add('block',c,0,.85,z,d,1.34,.16);
      b.add('tube',c,0,1.5,z,d,.16,d,0,pi/2);
    }
    b.add('tube',cream,0,1.54,1.72,.62,.08,.62,0,pi/2);
    b.add('tube',light,0,1.54,1.78,.49,.08,.49,0,pi/2,0,night?glow:matte);
    b.add('round',gold,.38,.83,1.75,.16,.16,.16);
    b.add('crescent',night?'#ffdb66':gold,0,2.92,1.53,.44,.44,.44,.34,0,0,night?glow:matte);
    for(let i=0;i<2;i++) b.add('soft','#e9bea0',0,.1+i*.13,2-i*.28,1.68-i*.17,.19,.58);
  } else {
    b.add('block','#92e6e5',0,1.13,0,3.92,2.12,2.92,0,0,0,glass);
    for(const i of [-1,1]){
      for(let k=-2;k<=2;k++){
        b.add('block',mint,k,.99,i*1.5,.1,2.14,.1);
        b.add('block',mint,i*2,1,k*.75,.1,2.14,.1);
        b.add('block',mint,i,2.68,k*.75,2.48,.12,.12,-i*.58);
      }
      b.add('block','#a9ece4',i,2.68,0,2.38,.055,3,-i*.58,0,0,glass);
      for(const h of [.33,2]){
        b.add('block',mint,0,h,i*1.5,4.18,.16,.17);
        b.add('block',mint,i*2,h,0,.17,.16,3);
      }
      b.add('block',wood,i*1.35,.64,0,1.08,.13,2.92);
      for(let j=0;j<5;j++){
        b.add('pot','#dd7346',i*1.35,.94,j*.55-1.1,.47,.5,.47);
        b.add('ball',j%2?'#96c646':'#55a85a',i*1.35,1.4,j*.55-1.1,.68,.61+.28*Math.sin(j),.6);
        b.add('ball','#ff6970',i*1.35,1.75,j*.55-1.1,.3,.33,.33);
      }
    }
    b.add('block',mint,0,3.34,0,.16,.16,3.24);
    b.add('soft',mint,.1,1,1.55,1.1,1.98,.12);
    b.add('soft',light,.1,1.29,1.63,.87,1.2,.05,0,0,0,night?glow:matte);
    b.add('round',gold,.47,.76,1.69,.16,.16,.16);
  }
  for(const i of [-1,1]){
    b.add('tube','#613b30',i*.78,1.88,1.84,.32,.43,.32);
    b.add('tube','#ffcf66',i*.78,1.88,1.84,.33,.29,.33,0,0,0,glow);
    b.add('tip',beam,i*.78,2.19,1.84,.5,.27,.5);
  }
  return b.build();
}

export function landscape(mobile:boolean,night:boolean){
  const b=new Batch();
  let seed=123;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  b.add('block','#a5cc64',0,-.22,0,70,.4,60);
  // River with a short timber crossing beyond the houses.
  b.add('block','#53bcca',0,.015,-6.2,60,.06,2.6);
  for(let k=0;k<11;k++) b.add('soft','#be7950',0,.19+.17*Math.sin(k*.314),-8+k*.35,1.9,.15,.34);
  for(const sign of [-1,1]){
    for(let k=0;k<=4;k++){
      const z=-8+k*.875;
      b.add('soft',wood,sign*.87,.59,z,.16,1,.16);
      b.add('ball',gold,sign*.87,1.09,z,.2,.16,.2);
      if(k<4)b.add('soft','#edac60',sign*.87,.94,z+.44,.12,.13,.92);
    }
    for(let j=0;j<23;j++){
      const x=sign*(1.36+j*.42),z=-7.6+rand()*.32;
      b.add('ball','#879189',x,.24,z,.77,.47+rand()*.4,.63);
      b.add('ball','#739d48',x,.52,z-.35,.86,.71+rand()*.51,.92);
      b.add('soft','#99e5eb',x,.059,z+rand()*2.19,.26+rand()*.43,.01,.06);
    }
    for(let j=0;j<14;j++){
      const x=sign*(1.39+j*.44);
      b.add('soft','#cf894d',x,.44,7.09,.25,.91,.14);
      b.add('tip','#ffca80',x,.98,7.09,.32,.26,.18);
      b.add('block',wood,x,.52,7.2,.45,.13,.11);
      for(let k=0;k<4;k++){
        const z=6.25+rand()*.77;
        b.add('ball',k%2?'#8aba3a':'#529145',x,.23,z,.56,.53,.54);
        flower(b,x+rand()*.24,.44+rand()*.25,z,['#fffce1','#fa6386','#fea032','#cc82ff'][j%4],.084);
      }
    }
    for(const [x,z] of [[1.15,7.09],[mobile?3.5:4.9,.06]]){
      b.add('soft',wood,sign*x,.62,z,.16,1.25,.16);
      b.add('tube','#603742',sign*x,1.25,z,.46,.68,.46);
      b.add('tube',night?'#ffc346':'#ffe5a9',sign*x,1.26,z,.47,.48,.47,0,0,0,glow);
      b.add('tip','#6a4c4b',sign*x,1.77,z,.7,.44,.7);
      b.add('ball',gold,sign*x,2,z,.13,.18,.13);
    }
  }
  for(let j=0;j<37;j++){
    const z=j*.418-6.8;
    if(z>-.15 && z<4.55) continue;
    b.add('tube',j%3?'#ffdc99':'#efc490',.19*Math.sin(z),.03+.005*(j%3),z,1.58,.055,.68,0,0,rand());
  }
  for(const s of [-1,1]){
    for(let j=0;j<17;j++){
      const t=j/16;
      b.add('tube',j%2?'#f6cc89':'#ffde9f',s*t*6,.053+.005*(j%3),-.59+.65*Math.sin(t*5),1,.055,.77,0,0,rand());
    }
    for(let j=0;j<10;j++){
      const x=s*(3.45+j*.93);
      b.add('soft','#cb8750',x,.48,1,.2,1,.22);
      b.add('tip','#fbd58d',x,1.06,1,.29,.19,.29);
      for(const h of [.34,.69]) b.add('soft','#e8b169',x+.46*s,h,1,.98,.16,.11);
    }
  }
  for(let j=0;j<37;j++){
    const back=j>8;
    const x=back?(rand()-.5)*30:(j%2?1:-1)*((mobile?5.78:7.75)+rand()*1.6);
    const z=back?-8.4-rand()*4:-3.8+j*1.19;
    b.add('pot',wood,x,1.24,z,.38,2.5,.67);
    for(let k=0;k<6;k++){
      const pink=j%3!==1;
      b.add('ball',pink?['#ff8c9c','#ffb3b5','#ffd1be'][k%3]:['#75aa49','#a2cf4a'][k%2],x+Math.sin(k)*1.04,2.83+rand()*.89,z+Math.cos(k),2.15,2.35,2.15);
    }
  }
  for(let j=0;j<180;j++){
    const x=(j%2?1:-1)*((mobile?3.35:4.77)+rand()*4.8),z=1.42+rand()*6;
    const h=rand()*.49+.3;
    b.add('ball',j%3?'#68a444':'#82ba52',x,.18,z,.9,h,.83);
    flower(b,x,h,z,night&&j%5===0?'#64efff':['#ff6687','#fffdee','#ffcb35','#cc91ed'][j%4],.065+rand()*.065);
  }
  for(let j=0;j<160;j++){
    const s=j%2?1:-1;
    const x=s*(1.56+rand()*6.3),z=4.62+rand()*1.47;
    if(j%5===0) flower(b,x,.18,z,j%3?'#fffde9':'#ffbf3c',.052);
    else b.add('ball',j%3?'#ffbdca':'#fff3bc',x,.02,z,.09,.024,.071);
  }
  for(let j=0;j<560;j++){
    const x=rand()*21-10.5,z=rand()*13-6;
    if(Math.abs(x)<2.15 || z<.32)continue;
    b.add('tip',j%3?'#83b951':'#cfdd73',x,.054,z,.14,.18,.1,.35);
  }
  return b.build();
}
export function farmer(){
  const b=new Batch(), skin='#ffc291', hair='#683324', cloth='#548568', straw='#ffbc56';
  for(const i of [-1,1]){
    b.add('soft',cloth,i*.21,.39,0,.35,.5,.4);
    b.add('soft','#efa133',i*.22,.19,.06,.4,.36,.56);
    b.add('round','#fff3cd',i*.45,.91,0,.32,.43,.38,i*.49);
    b.add('round',skin,i*.51,.72,.12,.28,.32,.34);
    b.add('soft',cloth,i*.21,.98,.235,.11,.47,.08);
    b.add('round',gold,i*.21,.94,.29,.08,.08,.07);
    for(let k=0;k<4;k++) b.add('round',hair,i*(.56+k*.04),1.45-.15*k,.09,.29-.02*k,.29,.28);
    b.add('ball','#f35046',i*.73,1,.18,.31,.16,.21);
  }
  b.add('round','#fff0cb',0,.88,0,.93,.84,.66);
  b.add('round',cloth,0,.72,.014,.94,.72,.69);
  b.add('round',hair,0,1.73,-.11,1.57,1.49,1.41);
  b.add('round',skin,0,1.67,.18,1.42,1.25,1.27);
  for(const i of [-1,1]){
    b.add('round',hair,i*.29,2.13,.56,.89,.43,.47,-i*.34);
    b.add('round',hair,i*.62,1.93,.32,.29,.69,.44,i*.32);
    b.add('round','#f36069',-.84+i*.146,2.46,.45,.37,.27,.22,-i*.4);
    b.add('round','#321e27',i*.284,1.768,.769,.19,.245,.113);
    b.add('round','#ffffff',i*.284-.015,1.828,.822,.063,.067,.046);
    b.add('round','#ff8875',i*.432,1.635,.675,.22,.106,.094);
  }
  b.add('round','#ac4b41',0,1.58,.802,.17,.105,.054);
  b.add('tube',straw,0,2.31,-.14,2.09,.105,2.09,0,-.28);
  b.add('round',straw,0,2.37,-.21,1.49,.97,1.49,0,-.28);
  b.add('tube','#eb5351',0,2.425,-.16,1.54,.19,1.54,0,-.28);
  b.add('tube','#299897',.48,.65,.544,.55,.54,.55);
  b.add('tube','#19565c',.48,.93,.544,.44,.03,.44);
  b.add('tube','#279696',.88,.69,.53,.14,.63,.14,-1.05);
  b.add('tube','#76cab1',1.14,.85,.53,.32,.12,.32,-1.05);
  b.add('crescent',gold,.46,.65,.83,.129,.129,.12);
  return b.build();
}

export function bunny(){
  const b=new Batch(), fur='#fff0d1';
  b.add('round',fur,0,.31,0,.61,.66,.58);
  b.add('round',fur,0,.73,.08,.83,.73,.74);
  for(const i of [-1,1]){
    b.add('round',fur,i*.16,.103,.2,.22,.19,.28);
    b.add('round','#422534',i*.15,.766,.43,.09,.12,.068);
    b.add('round','#ff9982',i*.216,.69,.38,.11,.067,.069);
  }
  b.add('round','#ad593e',0,.693,.45,.09,.07,.05);
  return b.build();
}

export function beds(plots:PlotTile[],mobile:boolean){
  const b=new Batch();
  for(const p of plots){
    const [x,z]=center(p,mobile);
    const d=mobile?1.17:1.5;
    b.add('soft',p.tilled?'#77402c':'#709347',x,.115,z,d,.22,d);
    b.add('soft',p.tilled?(p.watered?'#774136':'#b9683d'):'#91bd53',x,.21,z,d*.977,.17,d*.977);
    for(let i=0;i<8;i++){
      const dx=Math.sin(i*4.2+p.index)*d*.37,dz=Math.cos(3.71*i+p.index*5)*d*.39;
      if(p.tilled) b.add('ball',p.fertilized?'#ffdc6d':'#8c492c',x+dx,.29,z+dz,.12,.082,.097);
      else if(i<4) for(const sign of [-1,1])b.add('tip','#6ca33c',x+dx+.026*sign,.35,z+dz,.067,.167,.078,-sign*.5);
    }
    if(p.watered)b.add('tube','#739ec3',x+.28,.299,z+.31,.42,.018,.24);
    if(!p.cropId)continue;
    const c=CROP_MAP[p.cropId];
    const progress=p.growthDays/getEffectiveGrowDays(p,c);
    const size=(mobile?.77:1)*(.42+progress*.58);
    let y=.31;
    if(progress>0){
      const carrot=c.id==='carrot',berry=c.id==='strawberry';
      const col=p.quality==='golden'?gold:carrot?'#ff730e':berry?'#f8324f':c.id==='radish'?'#fff5df':c.palette.primary;
      const h=(carrot?.66:.61)*size;
      b.add(carrot?'pot':'ball',col,x,.31+h*.46,z,(carrot?.64:.83)*size,h*1.21,.77*size);
      if(berry) for(let k=0;k<5;k++)b.add('ball','#ffe379',x+Math.sin(k*1.21)*size*.22,.34+h*(k%2?.3:.65),z+.31*size,.058,.069,.08);
      y+=h*.83;
    }
    for(let j=-1;j<=1;j++){
      b.add('ball',j?'#66ae2f':'#93c942',x+j*.195*size,y+.21*size,z+j*.09,.3*size,(c.id==='strawberry'?.32:.65)*size,.32*size,-j*.82);
    }
    if(progress>=1){
      for(const angle of [0,pi/2]) b.add('ball','#fff58d',x+.46,y+.68,z,.093,.36,.096,angle,0,0,glow);
    }
  }
  return b.build();
}
export function center(p:PlotTile,mobile:boolean){
  const d=mobile?1.26:1.61;
  return [(p.col-1)*d+(mobile?.6:.39), (p.row-1)*d+2.12];
}
