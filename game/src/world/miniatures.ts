import * as T from 'three';
import {Batch,bloom,building,bunny,companion,cropModel,dressedFarmer,dressAccessories,gardenDecor,lantern,release} from './models';
import {position} from '../game/layout';
import {starter,starters,type Avatar,type Part,type Accessories} from '../game/avatar';
import type {Season} from '../game/types';
import type {Recipe} from '../game/business';
import {utensils} from './KitchenLife';
import {village} from './townModels';

export type Subject={kind:'portrait'|'outfit';avatar:Avatar;part?:Part;close?:boolean}
  |{kind:'charm';items:Accessories}
  |{kind:'map';night:boolean;season:Season}
  |{kind:'food';id:Recipe|'bridge'|'stall'}
  |{kind:'crest'|'greenhouse'|'cottage'}
  |{kind:'customer'|'pet'|'crop'|'decor'|'motif'|'weather';id:string;stage?:number;night?:boolean;silhouette?:boolean};

function portrait(avatar:Avatar,part?:Part,close=false){
  const rig=dressedFarmer(avatar,true);
  rig.tools.can.visible=false;
  rig.grip.position.set(0,.615,.084);
  rig.followHands();
  rig.parts.head.rotation.x=0;
  rig.parts.head.position.set(0,-1.33,0);
  rig.update(1);
  if(!part&&!close)return rig.base;
  const {head,shirt,hair,hat,overalls,trousers,shoes}=rig.parts;
  const group=new T.Group();
  const chosen=part==='top'?[shirt]:part==='bottom'?[overalls,...trousers]:
    part==='shoes'?shoes:part==='hair'?[hair]:part==='hat'&&avatar.partIds.hat!==3?[hat]:[head];
  for(const node of chosen)group.attach(node);
  release(rig.base);
  return group;
}

function customer(id:string){
  if(id==='grandma'||id==='uncle'||id==='pip'){
    const a=id==='uncle'?starters.boy:starter;
    return portrait({...a,partIds:{...a.partIds,hair:id==='pip'?2:1,hat:id==='pip'?1:3},
      paletteIds:{...a.paletteIds,hair:id==='pip'?2:4,hat:6},
      accessories:id==='pip'?{}:{glasses:{color:0,style:1}}},undefined,true);
  }
  const b=new Batch(),bear=id==='bear',fur=bear?'#ae6035':'#ffda56';
  b.add('face',fur,0,0,0,1.6,1.38,1.3);
  for(const i of [-1,1]){
    if(bear)b.add('round',fur,i*.59,.49,0,.51,.51,.32);
    b.add('round','#422138',i*.29,.05,.59,.126,.165,.09);
    b.add('round','#fffbea',i*.29-.02,.086,.636,.048,.046,.02);
    b.add('round','#ff9786',i*.45,-.094,.531,.185,.084,.06);
    b.add('ball',bear?'#fffbee':'#f59534',i*.18,.69,0,.54,bear?.48:.18,.48,i*.4);
  }
  b.add('round',bear?'#ffdaab':'#ff8b16',0,-.17,.61,.63,bear?.48:.22,.34);
  if(bear)b.add('ball','#4d2133',0,-.1,.79,.18,.12,.08);
  return b.build();
}

function product(id:Recipe|'bridge'|'stall'){
  const b=new Batch();
  if(id==='bridge'||id==='stall'){
    const stall=id==='stall';
    for(let i=-3;i<=3;i++){
      const h=stall?0:.22-i*i*.027;
      b.add('soft','#cb7941',i*.3,h,0,.29,stall?.75:.14,1);
      if(stall)b.add('soft',i%2?'#ff795b':'#fff3c2',i*.3,1,0,.31,.18,1.3,0,.17);
      else for(const z of [-.41,.41])b.add('soft','#983f2b',i*.3,h+.41,z,.32,.1,.12,-i*.15);
    }
    for(const x of [-.9,.9])for(const z of [-.41,.41])b.add('tube','#853a29',x,.29,z,.13,stall?1.38:.62,.13);
    if(stall)for(let i=-2;i<=2;i++)b.add('ball',i%2?'#fb5337':'#b0d943',i*.29,.49,0,.32,.32,.32);
    return b.build();
  }
  const {group,moving,product}=utensils(id);
  moving.visible=false;
  if(id==='bread'||id==='cake')b.add('tube','#88c5c7',0,-.04,0,1.18,.08,.89);
  else if(id==='honey')product.visible=false;
  else product.position.y=id==='fish'?.24:id==='flour'?.47:.42;
  group.add(b.build());
  return group;
}

function emblem(id:string){
  const b=new Batch(),gold='#ffb22c';
  if(id==='coin'){
    b.add('tube','#f18c21',0,0,0,1,.18,1,0,Math.PI/2);
    b.add('tube','#ffcf43',0,0,.09,.83,.05,.83,0,Math.PI/2);
    b.add('ball','#fff4a9',0,0,.14,.37,.56,.07);
  }else if(id==='letter'){
    b.add('soft','#fff2cb',0,0,0,1.4,.94,.16);
    for(const i of [-1,1]){
      b.add('soft','#d99355',i*.34,.22,.09,.8,.048,.04,.55*i);
      b.add('bud','#eb4b68',i*.09,0,.14,.32,.44,.15,-i*.61);
    }
  }else if(id==='gift'){
    b.add('soft','#e34d6d',0,0,0,1,.81,.88);
    b.add('soft','#ff8676',0,.35,0,1.09,.22,.97);
    b.add('soft',gold,0,.05,0,.21,.9,.99);
    for(const i of [-1,1])b.add('ring',gold,i*.18,.58,0,.44,.25,.5,i*.53);
  }else if(id==='boat'){
    b.add('pot','#a76437',0,0,0,1.4,.35,.58);
    b.add('tube','#763927',0,.55,0,.05,1,.05);
    b.add('tip','#66cdea',.26,.61,0,.58,.77,.2,.26);
    b.add('tip','#fff9ce',-.23,.51,0,.45,.6,.2,-.38);
  }else if(id==='crest'||id==='moon'){
    for(let i=0;i<24;i++){
      const a=1.23+i*.167,d=.06+.38*Math.sin(i*Math.PI/23);
      b.add('ball',gold,.6*Math.cos(a),.6*Math.sin(a),0,d,d,d);
    }
    if(id==='moon')return b.build();
    bloom(b,.37,.04,.21,'#ff7896',.35);
    b.add('blade','#83b843',.66,.06,0,.36,.69,.32,-.71);
  }else if(id==='lanterns')lantern(b,0,0,0,true);
  else if(id==='petals')bloom(b,0,0,0,'#ff86aa',.6);
  else if(id==='wings'){
    for(const i of [-1,1])for(const j of [-1,1])
      b.add('bud',j===1?'#4bd7ff':'#7a85f9',i*.31,j*.18,0,.47,.64,.2,-i*j*.68);
    b.add('round','#633f95',0,0,0,.13,.69,.17);
  }else if(id==='CLOUDY'||id==='RAINY'){
    for(let i=-1;i<=1;i++){
      b.add('ball',id==='RAINY'?'#8499c7':'#afd8ea',i*.35,i?0:.13,0,.71,.68,.72);
      if(id==='RAINY')b.add('bud','#61baff',i*.34,-.57,0,.14,.36,.12,-.4);
    }
  }else{
    const sun=id==='SUNNY';
    b.add('ball',gold,0,0,0,.79,.79,.79);
    for(let i=0;i<(sun?8:5);i++){
      const a=i*Math.PI*2/(sun?8:5);
      b.add('tip',sun?'#ff8323':gold,-.47*Math.sin(a),.47*Math.cos(a),0,sun?.19:.44,sun?.28:.55,.27,a);
    }
  }
  return b.build();
}

function make(s:Subject){
  switch(s.kind){
    case 'crop':return cropModel(s.id,s.stage??3,undefined,!s.silhouette);
    case 'portrait':case 'outfit':return portrait(s.avatar,s.part,s.close);
    case 'charm':{
      const b=new Batch();
      dressAccessories({...starter,accessories:s.items},b,b);
      return b.build();
    }
    case 'pet':return s.id==='mochi'?bunny(true).base:companion(s.id==='pangpond'?s.id:'marmalade').base;
    case 'customer':return customer(s.id);
    case 'decor':return gardenDecor([position(s.id,0,0)],false,4,!!s.night);
    case 'map':return village(s.night,s.season);
    case 'food':return product(s.id);
    case 'greenhouse':case 'cottage':return building(s.kind==='cottage',false);
    case 'weather':case 'motif':return emblem(s.id);
    case 'crest':return emblem('crest');
  }
}

let renderer:T.WebGLRenderer|undefined;
const cache=new Map<string,HTMLCanvasElement>();
const queue:Array<()=>void>=[];
function drain(){
  const start=performance.now();
  do{queue.shift()?.()}while(queue.length&&performance.now()-start<5);
  if(queue.length)requestAnimationFrame(drain);
}

function render(key:string){
  const s:Subject & {angle?:number}=JSON.parse(key);
  const map=s.kind==='map',night='night' in s&&s.night;
  const w=map?960:192,h=map?640:192;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,200);
  const sun=new T.DirectionalLight(night?'#ccdaff':'#fff0db',night?1.1:2.05);
  sun.position.set(-3,6,5);
  scene.add(sun,new T.HemisphereLight(night?'#92a1ff':'#fffaff',night?'#866696':'#ffe0c3',night?1.25:1.92));
  const group=make(s);
  scene.add(group);
  try{
    group.traverse(o=>o.layers.set(0));
    if(map){
      camera.position.set(0,60,26);
      camera.lookAt(0,0,0);
      camera.left=-23.7;camera.right=23.7;camera.top=15.8;camera.bottom=-15.8;
    }else{
      group.rotation.y=(s.angle??0)+(s.kind==='portrait'||s.kind==='customer'?-.08:-.31);
      group.rotation.x=s.kind==='pet'||s.kind==='portrait'||s.kind==='customer'?.16:.38;
      group.updateMatrixWorld(true);
      const box=new T.Box3();
      group.traverseVisible(node=>{
        if(node instanceof T.InstancedMesh&&!(s.kind==='crop'&&node.material.transparent)){
          node.computeBoundingBox();
          box.union(node.boundingBox!.clone().applyMatrix4(node.matrixWorld));
        }
      });
      if(box.isEmpty())throw Error('Empty model '+s.kind);
      group.position.sub(box.getCenter(new T.Vector3()));
      const size=box.getSize(new T.Vector3());
      camera.position.z=50;
      camera.zoom=1.86/Math.max(size.x,size.y);
    }
    camera.updateProjectionMatrix();
    if(!renderer||renderer.getContext().isContextLost()){
      renderer?.dispose();
      renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    }
    renderer.setSize(w,h,false);
    renderer.render(scene,camera);
    const copy=document.createElement('canvas');
    copy.width=w;copy.height=h;
    copy.getContext('2d')!.drawImage(renderer.domElement,0,0);
    if(s.kind==='crest')document.querySelector<HTMLLinkElement>('link[rel=icon]')?.setAttribute('href',copy.toDataURL());
    return copy;
  }finally{release(group)}
}

export function paint(target:HTMLCanvasElement,key:string,active:()=>boolean){
  const idle=!queue.length;
  queue.push(()=>{
    if(!active())return;
    try{
      const image=cache.get(key)??render(key);
      cache.delete(key);
      cache.set(key,image);
      if(cache.size>80)cache.delete(cache.keys().next().value!);
      const ctx=target.getContext('2d')!;
      ctx.clearRect(0,0,target.width,target.height);
      ctx.drawImage(image,0,0,target.width,target.height);
      target.dataset.ready='yes';
    }catch(error){
      target.dataset.ready='error';
      console.warn('Model preview unavailable',error);
    }
  });
  if(idle)requestAnimationFrame(drain);
}
