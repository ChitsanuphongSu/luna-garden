import type {CropDef} from '../game/types';
import type {Batch} from './models';

type Shape=Parameters<Batch['add']>[0];
type Charm='sparkle'|'crystal'|'heart'|'star'|'ring'|'fruit';
type Aura=[Charm,string,string,number,number];
// Signature, alternating tints, rhythm and offset of the constellation.
export const auras:Record<string,Aura>={
  rainbow_carrot:['sparkle','#ff86c1','#65efdf',.32,.4],
  crystal_radish:['crystal','#89eaff','#ffa9d7',.14,1],
  heart_tomato:['heart','#ff74a2','#fff1ac',.25,.1],
  starlight_cabbage:['star','#ffdb54','#a3faff',.18,.8],
  moon_pumpkin:['sparkle','#ffcb44','#fff7c2',.12,.25],
  cloud_berry:['heart','#ffadc9','#b6dcff',.19,1.2],
  honey_corn:['fruit','#ffab19','#ffe874',.24,.45],
  velvet_yam:['crystal','#ff7591','#ffc064',.29,1.25],
  aurora_turnip:['sparkle','#59efcd','#c993ff',.2,.95],
  rose_radish:['heart','#ff917d','#ffd45f',.16,.66],
  dew_melon:['ring','#6ceadd','#b1deff',.22,.16],
  luna_blossom:['star','#bc93ff','#ffdb6d',.26,.33],
  pearl_pea:['fruit','#fffce4','#58d9bf',.17,.6],
  jade_melon:['crystal','#34e9b8','#ccff82',.21,.25],
  star_lavender:['star','#ffd56a','#dc9cff',.33,1.1],
  solar_corn:['sparkle','#ff9a1f','#ffef63',.36,.73],
  comet_chili:['star','#ff6840','#ffd940',.43,.27],
  dusk_lantern:['sparkle','#c686ff','#ffc446',.13,.6],
  cloud_cap:['ring','#ffafdc','#8edaff',.15,1.3],
  tiny_forest:['fruit','#c4ff53','#56efbd',.31,1.02],
};

const tau=Math.PI*2;
export function harvestArt(b:Batch,c:CropDef,golden:boolean,scale:number,x:number,z:number,showAura=true){
  const id=c.id,{primary,secondary,leaf:l,accent:a}=c.palette;
  const p=golden?'#ffb22d':primary,q=golden?'#ffe295':secondary;
  const ivory='#fff9d5',mint='#a9d959',amber='#ffc039';
  const unit=scale/100;
  // Local coordinates in hundredths of a plant. +Z faces the collector.
  function add(shape:Shape,color:string,u:number,y:number,v:number,w:number,h=w,d=w,roll=0,pitch=0,yaw=0){
    b.add(shape,color,x+unit*u,.31+y*unit,z+v*unit,w*unit,h*unit,d*unit,roll,pitch,yaw);
  }
  function ring(count:number,fn:(angle:number,i:number)=>void,offset=0){
    for(let i=0;i<count;i++)fn(offset+tau*i/count,i);
  }
  function leaves(y:number,n=5,len=36,spread=.76,r=2){
    b.wind='leaf';
    ring(n,(t,i)=>add('blade',i%2?mint:l,Math.sin(t)*r,y,Math.cos(t)*r,len*.53,len*(i%2?.88:1),len*.58,0,spread,t),.47);
    b.wind=undefined;
  }
  function shine(u:number,y:number,v:number,r=7){
    add('round',ivory,u,y,v,r,r*1.38,r*.42,-.53,-.34);
    add('round',ivory,u+r,y+r*.58,v-r*.14,r*.44);
  }
  function petals(n:number,y:number,r:number,w:number,h:number,tilt:number,first:string,second:string,offset=0){
    ring(n,(t,i)=>add('bud',i%2?first:second,r*Math.sin(t),y,r*Math.cos(t),w,h,w*.53,0,tilt,t),offset);
  }
  function flower(u:number,y:number,v:number,color:string,r:number){
    add('bloom',color,u,y,v,r,r,r,0,-.56);
    add('fruit',amber,u,y+r*.09,v+r*.15,r*.36);
  }
  function stalk(y:number,h:number,offset=0){
    add('tube',l,offset,y,0,6,h,6,-.18);
    add('blade',mint,offset,y+h*.29,0,14,25,17,-1.05);
  }

  switch(id){
    case 'radish':
      add('fruit',q,0,33,0,66,64,64);
      add('fruit',p,0,49,0,62,37,60);
      add('carrot',q,3,9,0,15,24,13,-.37);
      leaves(61,5,43,.55);
      shine(-13,55,26);
      break;
    case 'carrot':case 'rainbow_carrot':{
      const rare=id==='rainbow_carrot';
      add('carrot',rare||golden?p:'#ff832d',0,43,0,rare?35:58,72,rare?35:56);
      if(rare){
        ['#f1819b','#ffaf4b','#ffe16a','#85dbab','#8bc6ff',a].forEach((color,i)=>{
          const d=[31,41,47,52,55,51][i];
          add('tube',color,0,21+i*9,0,d,10,d);
        });
      }else for(let i=0;i<3;i++)
        add('bud',a,i%2?8:-7,31+i*13,18+i*3,15,3,5,.12);
      leaves(69,rare?7:5,42,.53);
      if(rare)add('star',ivory,0,73,21,18,18,5,.16,-.4);
      break;
    }
    case 'cabbage':case 'starlight_cabbage':
      add('fruit',q,0,34,0,65,62,65);
      petals(8,27,31,35,48,.53,p,l);
      petals(7,45,24,29,37,-.39,p,q,.39);
      if(id==='starlight_cabbage'){
        petals(5,59,14,18,29,.94,q,q);
        add('star',a,0,69,4,37,37,10,.12,-.96);
      }else leaves(55,4,18,1.15);
      break;
    case 'strawberry':case 'cloud_berry':{
      const cloud=id==='cloud_berry';
      add('carrot',cloud||golden?p:'#fa4359',0,40,0,77,64,76);
      if(cloud){
        petals(9,46,28,28,30,.5,q,p);
        flower(0,65,19,a,27);
      }
      for(let i=0;i<3;i++)ring(7,(t)=>{
        const r=[26,32,36][i];
        add('bud',a,r*Math.sin(t),20+i*14,r*Math.cos(t),5,7,5,0,.24,t);
      },i*.44);
      leaves(66,6,30,1.38);
      stalk(70,13);
      break;
    }
    case 'tomato':case 'heart_tomato':
      if(id==='heart_tomato'){
        add('heart',p,0,39,0,83,81,42,0,-.12);
        for(const side of [-1,1])add('round',p,side*15,47,0,45,49,53,-side*.57);
        add('heart',a,8,47,27,17,15,4,-.19,-.32);
        shine(-19,59,22);
      }else{
        add('fruit',p,0,34,0,75,66,73);
        petals(6,33,18,37,57,.06,p,p);
        shine(-16,46,32,9);
      }
      leaves(61,5,34,1.52);
      stalk(69,18);
      break;
    case 'corn':case 'honey_corn':case 'solar_corn':{
      const solar=id==='solar_corn',honey=id==='honey_corn';
      add('fruit',solar?p:q,0,46,0,45,83,45);
      for(let j=0;j<7;j++)ring(7,(t,i)=>{
        const radius=j===6?13:j===5?17:20;
        add('soft',solar?(i%2?p:a):(i+j)%4?p:q,radius*Math.sin(t),20+10*j,radius*Math.cos(t),14,12,12,0,0,t);
      },j*.07);
      leaves(1,5,62,.39,7);
      if(honey){
        for(const i of [-1,0,1])add('carrot','#ff9416',i*11,71+i*6,21,14,i?21:32,11);
        add('fruit','#ffae1d',0,86,0,39,17,39);
        shine(-6,87,15,5);
      }else if(solar){
        ring(12,t=>add('tip',amber,-Math.sin(t)*35,54+Math.cos(t)*40,-5,17,26,15,t));
        add('star',ivory,0,60,27,26,26,6,.12,-.2);
      }else leaves(83,3,17,.4);
      break;
    }
    case 'sweet_potato':case 'velvet_yam':
      add('fruit',p,0,31,0,89,46,52,.4);
      add('bud',q,26,43,0,39,37,41,.43);
      leaves(50,3,28,.83,5);
      if(id==='velvet_yam'){
        for(let i=-1;i<=1;i++)add('crystal',i?a:'#ff8598',i*17,36+i*6,23,19,27,13,-.31);
        add('ring',a,-17,26,0,55,53,81,0,0,1.54);
      }else for(let i=-1;i<=1;i++)add('bud',a,i*17,34+i*6,24,4,9,4,.4);
      break;
    case 'pumpkin':case 'moon_pumpkin':case 'dew_melon':{
      const dew=id==='dew_melon';
      ring(dew?7:10,(t,i)=>add('fruit',i%2?q:p,22*Math.sin(t),33,22*Math.cos(t),30,dew?65:55,39,0,0,t));
      add('fruit',p,0,33,0,65,57,65);
      stalk(64,22);
      if(dew){
        ring(7,(t,i)=>add('bud','#a2f6f9',40*Math.sin(t),32+i%3*8,40*Math.cos(t),8,13,8));
        shine(-4,43,44,4);
      }else if(id==='moon_pumpkin'){
        add('crescent',a,0,44,41,17,17,32,.48,-.3);
        add('star','#fff9bf',11,49,45,11,11,4,.3,-.45);
      }else leaves(58,3,27,1.15);
      break;
    }
    case 'snow_turnip':case 'aurora_turnip':case 'crystal_radish':{
      const crystal=id==='crystal_radish',aurora=id==='aurora_turnip';
      add(crystal?'crystal':'fruit',p,0,crystal?43:31,0,84,crystal?86:56,78);
      if(crystal){
        ring(6,(t,i)=>add('crystal',i%2?q:a,23*Math.sin(t),36,23*Math.cos(t),24,52,24,0,.47,t));
        leaves(67,4,31,.93);
      }else if(aurora){
        for(let i=0;i<4;i++)add('fruit',[q,'#81c8ed',p,'#bbefc3'][i],0,22+i*9,0,82-i*i*2,27,78-i*i*2,.14);
        petals(5,66,13,15,41,.38,q,l);
      }else{
        leaves(52,6,33,.84);
        ring(6,t=>add('soft',a,-Math.sin(t)*7,32+Math.cos(t)*7,39,3,16,3,t));
      }
      break;
    }
    case 'winter_berry':
      ring(5,(t,i)=>add('fruit',i%2?p:q,23*Math.sin(t),25,23*Math.cos(t),38));
      for(const side of [-1,1]){
        add('fruit',p,side*15,50,0,42);
        flower(side*15,60,17,a,15);
      }
      leaves(59,4,32,.91);
      break;
    case 'rose_radish':case 'luna_blossom':{
      const luna=id==='luna_blossom';
      leaves(2,7,49,.95);
      add('fruit',p,0,29,0,55,48,55);
      petals(9,37,29,28,46,luna?1.08:.68,p,q,.31);
      petals(7,49,19,25,39,luna?.72:.26,q,p);
      petals(5,57,10,17,26,luna?.43:-.2,p,p,.5);
      if(luna)add('crescent',a,0,77,8,17,17,34,.67,-.43);
      else add('bud',a,0,65,0,13,17,13);
      break;
    }
    case 'pea':case 'pearl_pea':
      leaves(1,4,35,.84);
      add('tube',l,0,22,-3,6,41,6);
      add('bud',q,0,45,0,96,36,31,.37);
      add('bud',p,0,39,12,93,20,26,.37);
      for(let i=-1;i<=1;i++){
        add('round',a,i*21,49+i*8,14,21);
        shine(i*21-4,53+i*8,23,4);
      }
      if(id==='pearl_pea'){
        flower(30,69,6,ivory,24);
        add('ring',amber,-33,28,11,17,17,20);
        add('round',ivory,-33,16,11,13);
      }else add('blade',l,31,57,0,13,25,13,-.68);
      break;
    case 'cucumber':
      leaves(1,5,31,.99);
      add('fruit',p,0,42,0,36,89,36,-.49);
      ring(5,t=>{
        for(let i=-2;i<=2;i++)add('bud',a,i*6+15*Math.sin(t),42+i*11-7*Math.sin(t),16*Math.cos(t),4);
      });
      flower(18,79,4,'#ffe345',21);
      break;
    case 'watermelon':case 'jade_melon':
      add('fruit',p,0,39,0,79,74,79);
      ring(10,t=>{
        if(id==='jade_melon'){
          add('crystal',q,35*Math.sin(t),40,35*Math.cos(t),21,56,14,0,0,t);
          add('crystal',a,41*Math.sin(t),40,41*Math.cos(t),9,28,8,0,0,t);
        }else for(let j=-1;j<=1;j++){
          const u=t+j*.08,r=j?33:38;
          add('bud',q,r*Math.sin(u),39+j*19,r*Math.cos(u),8,28,7,0,-j*.59,u);
        }
      });
      stalk(79,16);
      if(id==='jade_melon')petals(6,76,14,13,31,.7,a,p);
      else add('ring',l,-9,83,1,18,15,40);
      break;
    case 'lavender':case 'star_lavender':
      leaves(2,6,46,.8);
      for(let i=-1;i<=1;i++){
        const y=85-i*i*15;
        add('tube',l,i*11,y/2,0,4,y,4,-i*.32);
        for(let j=0;j<5;j++)ring(3,t=>add('bud',j%2?p:q,(21-j*2)*i+5*Math.sin(t),y-j*7,5*Math.cos(t),10,15,10,0,.44,t),j);
        if(id==='star_lavender')add('star',a,i*22,y+6,5,20,20,6,i*.34,-.38);
      }
      break;
    case 'sunflower':
      stalk(26,52);
      leaves(8,4,38,.95);
      ring(14,(t,i)=>add('bud',i%2?p:a,-28*Math.sin(t),57+28*Math.cos(t),0,16,30,15,t));
      add('fruit',q,0,57,0,47,47,28);
      ring(9,t=>add('fruit',p,13*Math.sin(t),57+13*Math.cos(t),12,5));
      add('bud',l,0,57,-12,40,40,13);
      break;
    case 'chili':case 'comet_chili':
      leaves(0,4,29,.94);
      for(let i=0;i<8;i++)add('fruit',i<5?p:q,14-i*i*.87,69-i*8,0,33-3.6*i,29-i*1.6,31-i*3,-i*.15);
      add('fruit',l,14,79,0,34,15,32);
      stalk(88,17,14);
      if(id==='comet_chili'){
        add('star',a,13,61,16,23,23,5,-.2,-.3);
        for(let i=0;i<3;i++)add('bud',i?a:'#ff9430',-22+i*7,30+i*9,-2,8,39-i*5,9,1.02);
      }else shine(5,66,14,5);
      break;
    case 'eggplant':
      add('fruit',p,-6,32,0,56,61,53,-.38);
      add('fruit',p,6,56,0,39,57,37,-.32);
      add('bud',l,12,77,0,43,18,38);
      stalk(85,21,12);
      shine(-17,43,23);
      flower(23,76,11,a,17);
      break;
    case 'garlic':case 'dusk_lantern':
      petals(8,33,20,29,59,-.19,p,q);
      add('fruit',p,0,37,0,48,61,48);
      if(id==='garlic'){
        add('carrot',p,0,65,0,25,39,22,3.02);
        leaves(77,3,19,.74);
      }else{
        petals(6,69,15,18,30,.97,l,l);
        add('tube',a,0,11,0,42,8,42);
        add('star',a,0,41,31,23,23,6,0,-.15);
        ring(8,t=>add('bud',a,28*Math.sin(t),34,28*Math.cos(t),5,47,5),.39);
        add('ring',amber,0,81,0,23,23,39);
      }
      break;
    case 'shiitake':case 'cloud_cap':
      add('bud',a,0,26,0,34,55,35,.09);
      add('fruit',q,0,43,0,81,31,79);
      add('fruit',p,0,56,0,85,43,82);
      if(id==='cloud_cap'){
        petals(7,58,27,37,34,.45,p,p);
        add('bud',p,-6,71,0,54,44,51);
        for(let i=-1;i<=1;i++)add('crystal','#8acfff',i*22,25+i*i*6,25,9,16,9);
      }else{
        for(const side of [-1,1])add('bud',a,0,72,14,5,33,6,side*.8,-1);
        ring(7,t=>add('fruit',a,32*Math.sin(t),67,32*Math.cos(t),7));
      }
      break;
    case 'broccoli':case 'tiny_forest':
      add('pot',l,0,23,0,33,46,28);
      leaves(5,5,46,.84);
      if(id==='tiny_forest'){
        add('tuft',p,0,31,0,89,38,79);
        for(let i=-1;i<=1;i++){
          const y=72-i*i*17;
          add('tube','#945832',i*24,48,0,7,27,7);
          for(let j=0;j<3;j++)add('tip',j===0?q:j===1?p:a,i*24,y+j*10,0,37-j*6,33-j*3,37-j*6);
        }
        for(const side of [-1,1])flower(19*side,42,28,ivory,14);
      }else{
        petals(7,51,24,39,38,.31,p,q);
        add('tuft',p,0,64,0,53,41,54);
        ring(9,t=>add('bud',p,24*Math.sin(t),65,24*Math.cos(t),18));
      }
      break;
    default:throw Error('Missing harvest art: '+id);
  }

  const aura=auras[id];
  if(!showAura||!aura)return;
  const [shape,first,second,speed,phase]=aura;
  const legendary=c.rarity==='legendary';
  ring(legendary?5:3,(t,i)=>{
    const u=47*Math.cos(t),v=38*Math.sin(t);
    const y=67+21*Math.sin(t*2+phase);
    const r=(i%2?10:14)*unit;
    const tint=i%2?second:first;
    b.glint(i%2?'sparkle':shape,tint,x+u*unit,.31+y*unit,z+v*unit,r,.25*Math.sin(t),speed);
    if(i===0||legendary&&i===2)b.light(x+u*unit,.31+y*unit,z+v*unit,r*3,tint);
  },phase);
}
