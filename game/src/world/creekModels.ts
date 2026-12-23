import {Batch,building,grass,bloom,lantern,glow} from './models';
import type {Season} from '../game/types';
import type {Recipe} from '../game/business';

const wood='#986043',cream='#ffefce',gold='#ffb239';
export const pot={x:-.85,z:-.82};
export const counter={x:-2,z:-1.5};

export function riverside(night:boolean,season:Season,time:{value:number}){
  const b=new Batch(time),winter=season==='WINTER',fall=season==='AUTUMN';
  const lawn=winter?'#d7e5e3':fall?'#d6ad5a':'#b2ce66';
  b.add('block',lawn,0,-.48,0,90,.32,90,0,0,0,grass);
  b.add('block',lawn,14.9,-.15,0,41,.3,48,0,0,0,grass);
  b.add('block',lawn,-23,-.15,0,27.4,.3,48,0,0,0,grass);
  b.add('block',night?'#376799':'#51c5ca',-7.45,-.23,0,3.85,.2,48);
  for(let i=0;i<140;i++){
    const z=i*.27-18;
    for(const side of [-1,1]){
      const x=-7.45+side*(1.94+.14*Math.sin(z*3));
      b.add('ball',i%3?'#9eaba1':'#ced0ac',x,-.06,z,.53,.32+.17*Math.cos(i*3),.51);
      if(i%4===2&&Math.abs(z-3.5)>1.5)bloom(b,x+side*.08,.27,z,cream,.12);
    }
    b.add('soft',i%3?'#9fe4db':cream,-7.45+1.47*Math.sin(i*13),-.115,z,.34,.02,.046,0,0,.12);
  }
  for(let j=-7;j<=7;j++){
    const x=-7.45+j*.3,y=.09+.2*Math.cos(j*.22);
    b.add('soft',j%2?'#c47f4c':'#e49f61',x,y,3.5,.29,.19,2.13);
    for(const z of [2.51,4.49]){
      b.add('soft',wood,x,y+.5,z,.34,.12,.15,Math.sin(-j*.22)*.14);
      if(j%3===0)b.add('tube',wood,x,y+.27,z,.16,.78,.16);
    }
  }
  function path(x:number,z:number){
    b.add('soft','#e8be84',x,.012,z,1.56,.036,1.54,0,0,.14*Math.sin(x+z));
    b.add('soft','#f1d29a',x+Math.sin(z+x*3)*.35,.039,z+.17,.45,.027,.36,0,0,x+z);
  }
  for(let i=0;i<9;i++)path(-4.72+i*.39,3.5);
  for(let i=0;i<10;i++)path(-2.14,-1.36+.52*i);
  for(let i=0;i<9;i++)path(-1.55+i*.65,-1.84);
  for(let i=0;i<100;i++){
    const x=6.38*Math.sin(i*2.4)+.87,z=-.08+6.35*Math.cos(i*2.4);
    if(z<4.9&&x<5.6&&x> -4.7||Math.abs(z-3.5)<1.36&&x<0)continue;
    const r=.26+.21*Math.abs(Math.cos(i));
    b.wind='flower';
    b.add('ball',i%2?'#87ad42':'#649545',x,r*.44,z,r*2,r*1.5,r*2);
    bloom(b,x,r*1.32,z,[cream,'#ff829f','#ffc537','#c0a0ff'][i%4],r*.47);
    b.wind=undefined;
  }
  for(let i=-7;i<=7;i++){
    const x=i*1.18;
    for(const z of [-2.78,5.57]){
      if(x<-.12||x>5.6||z<0&&x>3.8)continue;
      b.add('soft',wood,x,.36,z,.14,.73,.15);
      b.add('soft','#de9b5b',x+.59,.42,z,1.2,.19,.11);
    }
  }
  for(let i=0;i<110;i++){
    const x=i%3===0?-10.82-(i%5)*1.55:i%3===1?8.35+i%5*1.53:(i%19)*1.18-5.5;
    const z=i%3===2?(i%2?-8.4:12.45)+Math.sin(i)*1.1:i%23-11;
    const pink=i%4===0||i%7===0;
    b.shade(x,z,4.2,3.6);
    b.add('tube',wood,x,.97,z,.39,2,.4);
    b.wind='tree';
    for(let k=0;k<6;k++){
      const a=k*2.4,px=x+Math.cos(a)*.85,pz=z+Math.sin(a)*.8;
      const tint=winter?'#e2f0ee':pink?(k%2?'#ffabc6':'#ffdae2'):fall?(k%2?'#ffbe4d':'#e68146'):(k%2?'#92bc45':'#67974b');
      b.add(pink?'crown':'tuft',tint,px,2.2+(k%3)*.56,pz,2.22,2.12,2.27,a,.2,a);
    }
    b.wind=undefined;
  }
  for(const [x,z] of [[-5.36,2.43],[-5.36,4.57],[-3.85,-1.27],[4.67,-2.68],[5.45,5.6],[-.41,5.58]]){
    b.add('tube',wood,x,.62,z,.12,1.31,.12);
    lantern(b,x,1.46,z,night);
    if(night)b.light(x,.09,z,3.1);
  }
  // Harvest cart, crates and herbs belong to the kitchen garden.
  for(const [x,z] of [[-4.83,-1.31],[5.65,-2.37],[4.59,-3.23]]){
    for(const side of [-1,1]){
      for(let k=0;k<3;k++){
        b.add('soft','#cb894e',x,.14+k*.18,z+side*.39,1.14,.15,.1);
        b.add('soft','#e6ad67',x+side*.52,.14+k*.18,z,.1,.15,.83);
      }
    }
    for(let i=0;i<8;i++){
      const px=x-.33+i%4*.22,pz=z-.16+Math.floor(i/4)*.32;
      b.add('ball',i%2?'#ff8344':'#ffb62e',px,.54,pz,.27,.27,.27);
      b.add('blade','#658637',px,.73,pz,.1,.23,.12,-.45);
    }
  }
  // Copper cauldron at the outdoor kitchen hatch.
  const {x,z}=pot;
  b.add('tube','#795043',x,.21,z,1.1,.4,1.1);
  for(let k=0;k<9;k++){
    const a=k*Math.PI*2/9;
    b.add('soft','#b16849',x+Math.sin(a)*.46,.23,z+Math.cos(a)*.46,.29,.36,.29,0,0,a);
  }
  b.add('ball','#b45832',x,.68,z,1.06,.72,1.06);
  b.add('tube','#efa354',x,.91,z,1.06,.11,1.06);
  for(const i of [-1,1])b.add('soft',wood,x+i*.58,.85,z,.29,.11,.14);
  b.add('tube',gold,x,.97,z,.92,.05,.92);
  const group=b.build();
  const kitchen=building(true,night,time,{roof:'#e66e39',plaster:cream,door:'#679351',chimney:1.37,
    details(h){
      for(let j=-3;j<=3;j++){
        const c=j%2?'#7fba66':cream;
        h.add('soft',c,j*.29,2.51,1.94,.3,.1,.88,0,.32);
        h.add('soft',c,j*.29,2.27,2.35,.3,.27,.11);
      }
      h.add('soft',wood,0,2.96,1.6,1.86,.64,.13);
      for(let i=-1;i<=1;i++)h.add('ball',gold,i*.35,2.97,1.75,.48,.34,.27,0,0,0,night?glow:undefined);
    }});
  kitchen.position.set(-2,0,-3.97);
  group.add(kitchen);
  return group;
}

export const dishColors:Record<Recipe,string>={
  soup:'#ff9f24',jam:'#f04359',cake:'#db8b55',honey:'#ffc834',bread:'#e8923a',flour:'#fff3ca',fish:'#7faaa3'
};
export function parcel(id:Recipe){
  const b=new Batch();
  b.add('soft',dishColors[id],0,0,0,.63,.49,.49);
  b.add('soft',cream,0,.2,0,.67,.11,.52);
  b.add('soft','#b25436',0,.04,0,.09,.58,.54);
  for(const i of [-1,1])b.add('ball','#fbd558',i*.11,.33,0,.29,.14,.13,.42*i);
  return b.build();
}
