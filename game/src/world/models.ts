import {irisColors,type FaceIds,colors,tones,starter,type Avatar} from '../game/avatar';
import { characterRig, windMaterial, type Breeze, type WindKind } from './gardenMotion';
import { cherryCluster, blade, mound, shingle } from './gardenForms';
import { finish } from './gardenSurfaces';
import { organic, blossom, face, hatBrim, lock } from './softForms';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PlotTile } from '../game/types';
import { harvestArt } from './harvestArt';
import { CROP_MAP } from '../game/data';
import { getEffectiveGrowDays } from '../game/engine';

const moon = new T.Shape();
moon.absarc(0,0,1,Math.PI/3,Math.PI*5/3,false);
moon.absarc(.68,0,Math.hypot(.18,Math.sqrt(.75)),Math.atan2(-Math.sqrt(.75),-.18),Math.atan2(Math.sqrt(.75),-.18),true);
// A reusable cross-section for arched doors, windows and the curved cottage gable.
function profile(shape:T.Shape,bevel=.025){
  const geo=new T.ExtrudeGeometry(shape,{depth:1,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:10});
  geo.center();
  return geo;
}
const arch=new T.Shape();
arch.moveTo(-.5,-.5); arch.lineTo(.5,-.5); arch.lineTo(.5,.1);
arch.bezierCurveTo(.5,.64,-.5,.64,-.5,.1); arch.closePath();
const facade=new T.Shape();
facade.moveTo(-2,0); facade.lineTo(2,0); facade.lineTo(2,2.16);
facade.bezierCurveTo(1.03,2.38,.98,4.1,0,4.1);
facade.bezierCurveTo(-.98,4.1,-1.03,2.38,-2,2.16); facade.closePath();

// Feathered contact shadows and warm pools of lantern light, shared across instances.
function falloff(power:number) {
  const pixels=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++){
    const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
    pixels.set([255,255,255,255*Math.pow(Math.max(0,1-r*r),power)],i*4);
  }
  const texture=new T.DataTexture(pixels,64,64);
  texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}
const shadow=new T.MeshBasicMaterial({map:falloff(2.3),transparent:true,depthWrite:false,opacity:.46});
const halo=new T.MeshBasicMaterial({map:falloff(4),transparent:true,depthWrite:false,opacity:.56,blending:T.AdditiveBlending});
export const grass=finish('turf'), woodGrain=finish('timber'), strawWeave=finish('straw');
const clay=finish('clay'),linen=finish('linen'),locks=finish('locks');
const leafSurface=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94});

const smile=new T.Shape();
smile.moveTo(-.5,.34); smile.quadraticCurveTo(0,.55,.5,.34);
smile.bezierCurveTo(.39,-.64,-.39,-.64,-.5,.34);
// Reuse the same rounded stroke for mouths and brows, scaled in the local face plane.
function smileArc(){
  const curve=new T.QuadraticBezierCurve3(new T.Vector3(-.5,.12,0),new T.Vector3(0,-.33,.05),new T.Vector3(.5,.12,0));
  return new T.TubeGeometry(curve,16,.068,6,false);
}
function gemStar(n:number,inner:number){
  const s=new T.Shape();
  for(let i=0;i<2*n;i++){
    const a=Math.PI*i/n,r=i%2?inner:.5;
    if(i===0)s.moveTo(0,r);
    else s.lineTo(-Math.sin(a)*r,Math.cos(a)*r);
  }
  s.closePath();
  return profile(s,.012);
}
const heart=new T.Shape();
heart.moveTo(0,-.49);
heart.bezierCurveTo(-.92,.14,-.33,.68,0,.26);
heart.bezierCurveTo(.33,.68,.92,.14,0,-.49);
// Path stones sit flush in the ground. Keep their clipped corners and
// rounded lip without tessellating the buried underside like a cushion.
function paver(){
  const geo=new T.BufferGeometry(),pos:number[]=[],normals:number[]=[],index:number[]=[];
  const rim=[[.37,.5],[.5,.37],[.5,-.37],[.37,-.5],[-.37,-.5],[-.5,-.37],[-.5,.37],[-.37,.5]];
  for(const [radius,y] of [[1,-.5],[1,.33],[.91,.5]]){
    for(const [x,z] of rim){
      pos.push(x*radius,y,z*radius);
      const n=new T.Vector3(Math.abs(x)===.5?x:0,.14,Math.abs(z)===.5?z:0).normalize();
      if(y===.5)n.set(0,1,0);
      normals.push(n.x,n.y,n.z);
    }
  }
  for(let i=0;i<16;i++){
    const j=i%8===7?i-7:i+1;
    index.push(i,j,j+8,i,j+8,i+8);
  }
  for(let i=1;i<7;i++)index.push(16,i+16,i+17,0,i+1,i);
  geo.setIndex(index);
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  return geo;
}
const forms = {
  paver:paver(),
  fruit:new T.IcosahedronGeometry(.5,1), crystal:new T.OctahedronGeometry(.5),
  star:gemStar(5,.238), sparkle:gemStar(4,.145), heart:profile(heart,.017),
  lock:lock(),
  peach:face('#ff9078',.68),pink:face('#ff6399',.86),bare:face('#ffffff',0),
  arc:smileArc(),pillow:new RoundedBoxGeometry(1,1,1,3,.32),
  carrot:new T.LatheGeometry([
    [0,-.6],[.29,-.47],[.44,-.08],[.424,-.057],[.45,-.045],
    [.478,.16],[.453,.182],[.465,.191],[.383,.337],[.215,.438],[0,.439],
  ].map(([r,y])=>new T.Vector2(r,y)),12),
  crown:cherryCluster(),blade:blade(), mound:mound(), shingle:shingle(),
  face:face(), brim:hatBrim(), bloom:blossom(),
  tuft:organic(1,.82),bud:organic(0,.86),
  smile:profile(smile,.015),
  ring:new T.TorusGeometry(.5,.034,6,32),
  arch:profile(arch), gable:profile(facade), plane:new T.PlaneGeometry(),
  block: new T.BoxGeometry(), soft: new RoundedBoxGeometry(1,1,1,1,.13),
  ball: new T.DodecahedronGeometry(.5,0), round:new T.SphereGeometry(.5,28,20),
  pot:new T.CylinderGeometry(.5,.36,1,10), tube:new T.CylinderGeometry(.5,.5,1,16),
  tip:new T.ConeGeometry(.5,1,8), crescent:new T.ExtrudeGeometry(moon,{depth:.18,bevelSize:.05,bevelThickness:.04,bevelSegments:2}),
};
type Form=keyof typeof forms;

// At village scale these details span only a few pixels. Swap shared geometry
// on the local instances, leaving wardrobe previews and material hooks intact.
let townForms:Map<T.BufferGeometry,T.BufferGeometry>|undefined;
export function compactTown(group:T.Group){
  townForms??=new Map<T.BufferGeometry,T.BufferGeometry>([
    [forms.round,new T.SphereGeometry(.5,12,8)],
    [forms.pillow,mergeVertices(new RoundedBoxGeometry(1,1,1,1,.32))],
    [forms.soft,mergeVertices(forms.soft)],
    [forms.shingle,mergeVertices(shingle(true))],
    [forms.crown,cherryCluster(1)],
    [forms.bloom,blossom(5)],
    [forms.tube,new T.CylinderGeometry(.5,.5,1,10)],
    [forms.ring,new T.TorusGeometry(.5,.034,5,18)],
  ]);
  group.traverse(m=>{
    if(m instanceof T.InstancedMesh){
      const geometry=townForms!.get(m.geometry);
      if(geometry)m.geometry=geometry;
    }
  });
  return group;
}
const wood='#965338', cream='#ffdea0', mint='#94d8b3', gold='#ffb22d', green='#588738';
const matte=new T.MeshStandardMaterial({roughness:1,flatShading:true});
const smooth=new T.MeshStandardMaterial({roughness:.88});
const skinMaterial=new T.MeshStandardMaterial({roughness:.96,vertexColors:true});
const petalsMaterial=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.95});
const foliage=new T.MeshStandardMaterial({roughness:1});
foliage.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    vColor.rgb *= mix(vec3(.80,.61,.70),vec3(1.10,1.06,1.01),smoothstep(-.52,.3,position.y));
  `);
};
const surface:Partial<Record<Form,T.Material>>={
  crown:skinMaterial,blade:leafSurface,mound:finish('loam'),shingle:clay,gable:clay,
  arc:smooth,pillow:smooth,peach:skinMaterial,pink:skinMaterial,bare:skinMaterial,
  round:smooth,brim:strawWeave,face:skinMaterial,bloom:petalsMaterial,tuft:foliage,bud:foliage,soft:smooth,paver:smooth,
};
// Lightly shade the base of each faceted piece to keep overlapping petals and tiles distinct.
matte.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    vColor.rgb *= mix(vec3(.75,.68,.69),vec3(1.10,1.06,1.),smoothstep(-.55,.36,position.y));
  `);
};
export const glow=new T.MeshBasicMaterial();
const glass=new T.MeshStandardMaterial({transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide});
const pi=Math.PI;

// Group repeated shapes by geometry and material, keeping individual instance colours.
export class Batch {
  wind?:WindKind;
  // One animated material per bed, driven by the scene clock. No per-plant lights or frame callbacks.
  private shimmer?:T.MeshBasicMaterial;
  glint(shape:Form,color:string,x:number,y:number,z:number,r:number,tilt:number,speed:number){
    if(this.time&&!this.shimmer){
      const clock=this.time;
      this.shimmer=glow.clone();
      this.shimmer.onBeforeCompile=shader=>{
        shader.uniforms.lunaTime=clock;
        shader.vertexShader='uniform float lunaTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          vec3 origin=instanceMatrix[3].xyz;
          float rate=length(instanceMatrix[2].xyz)/length(instanceMatrix[0].xyz);
          float t=lunaTime*(1.15+rate*4.)+dot(origin,vec3(7.,3.,5.));
          float pulse=.5+.5*sin(t);
          vec3 transformed=position*(.55+.57*pulse);
          transformed.y+=.32*sin(t*.68);
          transformed.x+=.18*cos(t*.79);
        `);
      };
    }
    this.add(shape,color,x,y,z,r,r,r*speed,tilt,-.52,0,this.shimmer??glow);
  }
  private materials=new Map<string,T.Material>();
  constructor(private time?:Breeze,private fabric?:T.Material){}
  parts=new Map<string,{shape:Form,material:T.Material,items:[T.Matrix4,string][]}>();
  add(shape:Form,color:string,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0,ry=0,material:T.Material=this.fabric??surface[shape]??matte){
    if(this.wind && this.time){
      const id=this.wind+material.id;
      if(!this.materials.has(id))this.materials.set(id,windMaterial(material,this.wind,this.time));
      material=this.materials.get(id)!;
    }
    const key=shape+material.id;
    if(!this.parts.has(key)) this.parts.set(key,{shape,material,items:[]});
    const rotation=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
    this.parts.get(key)!.items.push([new T.Matrix4().compose(new T.Vector3(x,y,z),rotation,new T.Vector3(w,h,d)),color]);
  }
  shade(x:number,z:number,w:number,d:number,y=.013){
    this.add('plane','#44243a',x,y,z,w,d,1,0,-pi/2,0,shadow);
  }
  light(x:number,y:number,z:number,d:number,color='#ff9f38'){
    this.add('plane',color,x,y,z,d,d,1,0,-.48,0,halo);
  }
  build(cellSize=0){
    const group=new T.Group();
    const moving=new Set(this.materials.values());
    for(const {shape,material,items} of this.parts.values()){
      // Let Three cull distant terrain cells separately for the camera and
      // shadow pass. Keep small and blended batches together to limit draws.
      const cells=new Map<string,typeof items>();
      if(cellSize && items.length>=700 && (shape==='paver'||shape==='crown'||shape==='bloom') && !material.transparent){
        for(const item of items){
          const e=item[0].elements;
          const key=Math.round(e[12]/cellSize)+','+Math.round(e[14]/cellSize);
          if(!cells.has(key))cells.set(key,[]);
          cells.get(key)!.push(item);
        }
      }else cells.set('all',items);
      for(const batch of cells.values()){
        const mesh=new T.InstancedMesh(forms[shape],material,batch.length);
        batch.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))});
        mesh.castShadow=mesh.receiveShadow=!material.transparent && material!==glow;
        if(material===this.shimmer||moving.has(material)){
          mesh.layers.set(1);
          mesh.userData.ownedMaterial=true;
        }
        group.add(mesh);
      }
    }
    return group;
  }
}
export function release(group:T.Group){
  const owned=new Set<T.Material>();
  group.traverse(m=>{
    if(m instanceof T.InstancedMesh){
      if(m.userData.ownedMaterial)owned.add(m.material);
      m.dispose();
    }
  });
  owned.forEach(material=>material.dispose());
}
export function bloom(b:Batch,x:number,y:number,z:number,c:string,r:number){
  const spin=Math.sin(13*x+7*z)*1.4;
  const tilt=-.65+.31*Math.sin(5*x-13*z);
  const size=2.05*r;
  b.add('bloom',c,x,y,z,size,size,size,spin,tilt,.25*Math.cos(z*21));
  b.add('bud','#ffbb39',x,y-.32*r*Math.sin(tilt),z+.32*r*Math.cos(tilt),r*.93,r*.89,r*.87);

}

export function lantern(b:Batch,x:number,y:number,z:number,night:boolean){
  const bronze='#6b392d';
  b.add('tube',bronze,x,y,z,.288,.422,.288);
  b.add('tube',night?'#fff5ab':'#ffd283',x,y,z,.296,.323,.296,0,0,0,glow);
  b.add('tip',bronze,x,y+.319,z,.481,.245,.481);
  b.add('round',gold,x,y+.454,z,.095,.112,.095);
  for(const i of [-1,1])b.add('block',bronze,x+i*.099,y,z+.124,.023,.355,.036);
  if(night)b.light(x,y+.04,z+.199,1.56);
}
export type Facade={
  customRoof?:boolean; patchwork?:boolean; roof:string; plaster:string; door:string; chimney:number;
  details:(b:Batch)=>void;
};
export function building(house:boolean,night:boolean,time?:Breeze,style?:Facade){
  const roof=style?.roof;
  const b=new Batch(time);
  const light=night?'#ffc153':'#649793';
  b.add('soft','#b68d73',0,.13,0,4.05,.29,3.1);
  b.shade(0,0,7.7,6.1,.075);
  if(house){
    if(style?.customRoof)b.add('soft',style.plaster,0,1.25,0,4,2.34,3);
    else b.add('gable',style?.plaster??'#ffe5b9',0,2.12,0,1,1,2.92);
    // Sample the slope of each tile row along the bell-shaped roof.
    const ridge=[[0,4.23],[.42,4.12],[.78,3.78],[1.09,3.31],[1.43,2.84],[1.83,2.49],[2.31,2.34]];
    for(const i of [-1,1]){
      if(!style?.customRoof)for(let j=0;j<ridge.length-1;j++){
        const [x,y]=ridge[j], [nx,ny]=ridge[j+1];
        const a=i*Math.atan2(ny-y,nx-x), len=Math.hypot(ny-y,nx-x);
        const mx=i*(nx+x)/2,my=(y+ny)/2;
        b.add('block',roof?'#714332':'#bc7148',mx,my-.08,0,len+.08,.21,3.44,a);
        b.add('soft','#ffcd87',mx,my-.055,1.755,len+.09,.22,.135,a);
        for(let k=0;k<7;k++){
          const tile=['#ff895e','#ec653e','#ff9060','#ee7154','#ff7958'][(k*7+j*3)%5];
          const drop=.024*Math.sin(4.7*k+j);
          if(roof){
            // Contrast the exposed lip against a dark bed of overlapping tiles.
            const tint=new T.Color(style?.patchwork?[roof,'#99d6e4','#f3c4be','#7789c7'][(k+j*3)%4]:roof).multiplyScalar(.78+.085*((j*3+k*2)%5));
            b.add('shingle','#'+tint.getHexString(),mx+i*.104,my+.184+drop,k*.534-1.62,len+.24,.81,.498,i<0?a+pi+.19:a-.19);
          }else b.add('shingle',tile,mx+i*.092,my+.158+drop,k*.534-1.62,len+.218,.73,.519,i<0?a+pi+.105:a-.105);

        }
      }
      for(let k=0;k<4;k++){
        b.add('soft',k%2?'#edbe91':'#e1a87a',i*1.89,.44+k*.45,1.48,k%2?.22:.36,.19,.09);
      }
      // Deep inset arched windows with mullions and overflowing flower boxes.
      const x=i*1.36;
      b.add('arch','#ffe2a2',x,1.34,1.51,.955,1.41,.17);
      b.add('arch','#965737',x,1.34,1.62,.83,1.28,.11);
      b.add('arch',light,x,1.34,1.7,.685,1.14,.07,0,0,0,night?glow:matte);
      b.add('block',wood,x,1.34,1.75,.052,1.16,.05);
      b.add('block',wood,x,1.4,1.75,.7,.057,.05);
      b.add('soft','#a45a35',x,.72,1.79,1,.31,.44,0,0,0,woodGrain);
      b.add('soft','#e89654',x,.845,1.79,1.08,.084,.49);
      for(let k=0;k<8;k++){
        const px=x+(k-3.5)*.116;
        b.add('ball',k%2?'#57833e':'#71993f',px,.95,1.86,.25,.3,.29);
        b.wind='planter';
        bloom(b,px,1.06+.07*Math.sin(k*3.6),1.97,k%2?'#fff6ce':'#ff8986',.066);
        b.wind=undefined;
      }
      if(night)b.light(x,1.48,1.83,2.15);
    }
    if(!style?.customRoof)for(let j=0;j<7;j++) b.add('soft',roof??'#ff9969',0,4.34,j*.535-1.62,.36,.21,.56);
    const chimney=style?.chimney??1.37;
    if(chimney){
      for(let j=0;j<9;j++) b.add('soft',j%2?'#e59063':'#f3a879',chimney,2.94+j*.183,-.55,.6,.184,.63);
      b.add('soft','#ffd3a2',chimney,4.56,-.55,.79,.24,.8);
      b.add('block','#663941',chimney,4.69,-.55,.47,.04,.48);
    }
    b.add('arch','#af6b43',0,1.29,1.58,1.53,2.23,.25);
    b.add('arch','#df9a58',0,1.29,1.73,1.39,2.11,.11);
    b.add('arch',style?.door??'#569975',0,1.29,1.82,1.2,1.98,.08);
    b.add('tube','#9d573b',.406,1.048,1.877,.214,.043,.214,0,pi/2);
    for(let j=-2;j<=2;j++)b.add('block',style?'#71452f':'#2e624c',j*.21,.99,1.864,.014,1.37,.012);
    for(const [d,z,col] of [[.61,1.88,'#ebaa59'],[.48,1.96,light]] as const)
      b.add('tube',col,0,1.73,z,d,.095,d,0,pi/2,0,night&&d<.5?glow:matte);
    for(const a of [0,pi/2])b.add('block',wood,0,1.73,2.02,.046,.51,.04,a);
    b.add('round',gold,.41,1.03,1.95,.17,.17,.17);
    if(!style)b.add('crescent',night?'#fff19b':'#ffb728',0,2.82,1.56,.345,.345,.39,.34,0,0,night?glow:matte);
    if(!style?.customRoof){
    b.add('arch',wood,0,3.57,1.5,.65,.64,.11);
    b.add('arch',light,0,3.56,1.58,.54,.52,.05,0,0,0,night?glow:matte);
    for(const a of [0,pi/2])b.add('block',cream,0,3.54,1.63,.047,.55,.04,a);
    }
    if(night)b.light(0,2.88,1.7,1.21,'#e48415');
    for(let j=0;j<3;j++)b.add('soft','#ecbc95',0,.063+j*.105,2.44-j*.25,1.96-j*.13,.15,.54);
    if(!style?.customRoof)for(let j=0;j<19;j++){
      const x=-1.92+j*.068,y=2.03+Math.sin(j*.23)*.23+j*.044;
      b.add('bud','#71903b',x,y,1.87,.146,.127,.105);
      if(j%2===0)b.add('blade',j%4?'#699239':'#90b542',x,y,1.89,.28,.35,.23,j%4?.96:-1.7,-.2);
      if(j%5===0)bloom(b,x,y-.09,1.96,'#fff8ba',.049);
    }
    if(!style)for(let k=0;k<3;k++){
      const x=-1.68+(k===2?.2:k*.41),y=k===2?.55:.23;
      b.add('tube',wood,x,y,2.29,.41,.89,.41,0,pi/2);
      b.add('tube','#f8bf7a',x,y,2.75,.34,.018,.34,0,pi/2);
      b.add('tube','#d98a50',x,y,2.77,.19,.018,.19,0,pi/2);
    }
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
  if(house){
    for(let j=0;j<10;j++){
      const x=-1.963+j*.056;
      b.add('bud','#668835',x,1.11+j*.108,1.61,.139,.226,.12,-.63);
      if(j%2)b.add('blade',j%3?'#82a242':'#639138',x,1.14+j*.108,1.67,.264,.33,.22,j%3?.91:-1.56);
    }
    b.add('block',wood,.896,2.39,1.78,.091,.092,.65);
    lantern(b,.896,1.973,2.049,night);
  }else{
    for(const i of [-1,1]){
      b.add('block',mint,i*.513,2.57,1.526,.08,.752,.09);
      b.add('block',mint,i*.513,1.96,1.59,.146,.134,.15);
      b.add('soft','#b27946',i*1.36,.36,1.83,1.48,.64,.589,0,0,0,woodGrain);
      for(let j=0;j<6;j++){
        const px=i*(.82+j*.204);
        b.add('ball','#6aa342',px,.79,1.86,.37,.47,.42);
        b.wind='planter';
        bloom(b,px,.94+.12*Math.cos(j*4),2.029,j%2?'#ff6e63':'#ffcc49',.102);
        b.wind=undefined;
      }
      if(night)b.light(i*1.3,1.38,1.871,2.78);
    }
    for(const i of [-1,1]){
      b.add('block',mint,i*1.46,1.49,1.59,1.025,.067,.065);
      b.add('block',mint,i*2.03,1.51,0,.075,.073,3.18);
      for(let n=0;n<3;n++){
        const x=i*(.89+n*.42);
        b.add('soft','#995231',x,.41,2.139,.048,.515,.046);
      }
    }
    b.add('block',mint,.1,1.26,1.685,1,.067,.056);
    b.add('block',mint,.1,1.26,1.685,.063,1.25,.056);
    lantern(b,0,2.51,1.69,night);
    for(let j=0;j<14;j++){
      const a=j*pi/7;
      b.add('soft',j%2?'#b77540':'#c3834b',2.465+.383*Math.sin(a),.565,1.322+.383*Math.cos(a),.173,1.16,.088,0,0,a,woodGrain);
    }
    b.add('tube','#583531',2.465,1.008,1.322,.721,.05,.721);
    for(const z of [-1.51,1.51]){
      b.add('tube',mint,0,3.422,z,.189,.245,.189);
      b.add('tip','#b3ecc8',0,3.656,z,.303,.296,.303);
    }
    for(const y of [.167,.886])b.add('tube','#736062',2.465,y,1.322,.898,.096,.898);
  }
  style?.details(b);
  return b.build();
}

export function landscape(mobile:boolean,night:boolean,time?:Breeze,zones=1,season='SPRING',placements:Placement[]=[]){
  const b=new Batch(time);
  // Start at the G.4 bank layout, independent of the old random water glints.
  let seed=1853286637;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const pick=(colors:string[])=>colors[Math.floor(rand()*colors.length)];
  const leaves=['#548341','#81a934','#92b443','#609236'];
  const petals=['#fff4d3','#ff9a64','#ffb524','#fff6e9','#ff7486'];
  const pink=night?['#9785ed','#e4a2ff','#c787f0','#ffb3ef']:['#ff9a9e','#ffb5b0','#ff959c','#ffc2be'];
  b.add('block',season==='WINTER'?'#d2e8e9':season==='AUTUMN'?'#d6b755':night?'#648773':season==='SUMMER'?'#9fc358':'#b3c75d',0,-.2,0,70,.4,60,0,0,0,grass);
  // Place fans independently of the seeded layout, including on day/night switches.
  function spray(x:number,y:number,z:number,size:number,phase:number){
    for(let j=0;j<5;j++){
      const angle=phase+j*2.4;
      const length=size*(.79+.21*Math.cos(angle*7));
      b.add('blade',leaves[j%4],x,y,z,length*.55,length,length,
        -.78+.34*Math.sin(angle),-.27,angle);
    }
  }
  function shrub(x:number,z:number,r:number){
    // Preserve the foreground silhouette of Mochi on both aspect ratios.
    if(x<0 && z>4.72 && z<6.75)x=Math.min(x,mobile?-3.97:-6.15);
    b.shade(x,z,r*2.2,r*1.7);
    b.add('tuft',pick(leaves),x,r*.33,z,r*1.39,r,r*1.2);
    for(let k=0;k<6;k++) b.add('tuft',pick(leaves),x+Math.cos(k)*r*.52,r*(.52+.29*rand()),z+Math.sin(k)*r*.48,r*.51,r*.57,r*.55);
    for(let j=0;j<11;j++){
      const a=j*2.4+x*3;
      const radial=j<8?.54:.22;
      spray(x+r*radial*Math.cos(a),r*(j<8?.62:.79),z+r*radial*Math.sin(a),r*.47,a);
    }
  }
  function tree(x:number,z:number,s:number){
    b.shade(x,z,4.8*s,3.65*s);
    b.add('pot','#824832',x,.57*s,z,.41*s,1.27*s,.51*s,-.136);
    b.add('pot','#8f5037',x+.038*s,1.54*s,z,.31*s,1.08*s,.37*s,.25);
    for(let j=0;j<6;j++){
      const a=j*2.4;
      b.add('pot','#77412c',x+.264*s*Math.cos(a),.17*s,z-.264*s*Math.sin(a),.41*s,.81*s,.28*s,1.04,0,a);
      b.add('tube','#84472e',x+.71*s*Math.cos(a),1.96*s,z-.71*s*Math.sin(a),.184*s,1.88*s,.158*s,-.95,0,a);
    }
    for(const i of [-1,1]) b.add('tube','#884b35',x+i*.47*s,1.97*s,z,.245*s,1.64*s,.255*s,-i*.66);
    b.wind='tree';
    for(let k=0;k<15;k++){
      const a=k*2.4+.17*Math.sin(x+z), radius=(k<10?1.19:.62)+.18*Math.sin(k*7.73+x);
      const px=x+Math.cos(a)*radius*s, py=(k<10?2.56:3.38)*s+rand()*.49, pz=z+Math.sin(a)*radius*s;
      b.add('crown',pick(pink),px,py,pz,1.41*s,1.16*s,1.44*s,rand(),a*.42,a);
      // Tapered twigs emerge from the lower edge, with clusters at their tips.
      if(k<10){
        const reach=radius+.69;
        const rise=py/s-2.34;
        const len=Math.hypot(reach,rise);
        const tx=x+reach*s*Math.cos(a),tz=z+reach*s*Math.sin(a);
        b.add('pot','#814238',(x+tx)/2,(1.72+rise*.5)*s,(z+tz)/2,.116*s,len*s,.116*s,
          -Math.atan2(reach,rise),0,-a);
        for(let n=0;n<4;n++){
          const u=(n-1.5)*.124*s;
          const fx=tx+u*Math.sin(a),fy=py-(.53+.12*Math.cos(n*4))*s,fz=tz+u*Math.cos(a);
          b.add('bud',pink[(k+n)%4],fx,fy,fz,.23*s,.2*s,.19*s);
          bloom(b,fx,fy+.043*s,fz+.092*s,pink[(n+1)%4],s*(.072+.03*(n%2)));
        }
      }
      for(let j=0;j<16;j++){
        const az=rand()*pi*2, h=rand()*1.91-.95,dx=Math.cos(az)*Math.sqrt(1-h*h),dz=Math.sin(az)*Math.sqrt(1-h*h);
        const r=(.273+rand()*.261)*s;
        const bx=px+dx*.634*s, by=py+h*.56*s, bz=pz+dz*.66*s;
        b.add('bud',pick(pink),bx,by,bz,r,r*.92,r,az);
        if(dz>-.36 && h>-.69){
          const color=night?pink[(j+2*k)%pink.length]:['#fff0dd','#ffd4ce','#ffbfc3','#ff9caa'][(j+2*k)%4];
          const fx=bx+dx*r*.41,fy=by+h*r*.47,fz=bz+dz*r*.49;
          if(j%3===0){
            b.add('blade',k%2?'#9aab50':'#718948',bx,by,bz,.138*s,.285*s,.17*s,az,-.45);
          }
          bloom(b,fx,fy,fz,color,s*(.103+.039*Math.sin(j)));
          if(j%2===0){
            const side=j%4?1:-1;
            bloom(b,fx+side*.164*s,fy-.104*s,fz+.028*s,pink[(k+j)%4],.065*s);
            b.add('bud',pink[(k+3)%4],fx+side*.192*s,fy+.087*s,fz,.124*s,.164*s,.137*s,az);
          }
        }
      }
    }
    b.wind=undefined;
    shrub(x,z+.175,.77);
  }
  function flowers(x:number,z:number,s:number,count:number,c:string){
    b.wind='flower';
    for(let j=0;j<count;j++){
      const pz=z+(rand()-.5)*s,h=.28+rand()*.36;
      let px=x+(rand()-.5)*s;
      if(px<0 && pz>4.85 && pz<6.43)px=Math.min(px,mobile?-3.71:-5.95);
      b.add('tube',green,px,h/2,pz,.026,h,.026);
      for(const sign of [-1,1])b.add('blade',pick(leaves),px,.018,pz,.224,h*.94,.39,-sign*.65,-.32,.63*sign);
      if(c==='purple'){
        for(let n=0;n<5;n++)b.add('tuft',n<3?'#9971da':'#d09df7',px,h+n*.117,pz,.232-.023*n,.18,.217-.022*n);
      }else if(c==='tulip'){
        b.add('tuft',pick(['#fd6875','#ff9963','#ff9ab3']),px,h,pz,.245,.26,.242);
        for(const v of [-1,1]) b.add('tuft','#ff7485',px+.071*v,h+.066,pz,.122,.217,.2,-v*.24);
      }else bloom(b,px,h,pz,c||pick(petals),.078+rand()*.056);
    }
    b.wind=undefined;
    b.shade(x,z,s*1.47,s*1.2);
  }
  // Curved stream banks with an arched plank bridge.
  b.add('block',night?'#326cb2':'#58bdcc',0,.013,-6.52,60,.026,2.91);
  for(let k=0;k<13;k++){
    const z=-8.48+k*.31,y=.094+.387*Math.sin(k*pi/12);
    b.add('soft',k%2?'#c57b47':'#ce925b',0,y,z,1.87,.16,.31,0,-.31*Math.cos(k*pi/12),0,woodGrain);
    for(const i of [-1,1]){
      b.add('soft','#b56b3c',i*.86,y+.607,z,.097,.105,.368,0,-.31*Math.cos(k*pi/12),0,woodGrain);
      if(k%3===0)b.add('soft','#e4a065',i*.86,y+.792,z,.208,.085,.206);
      if(k%3===0)b.add('soft','#a95a36',i*.86,y+.32,z,.149,.877,.146,0,0,0,woodGrain);
      if(k===12){
        b.add('tube','#643923',i*.86,y+.839,z,.268,.214,.268);
        b.add('round',night?'#ffc458':'#ffe197',i*.86,y+.975,z,.224,.249,.224,0,0,0,glow);
        if(night)b.light(i*.86,y+.97,z+.07,1.26);
      }
    }
  }
  for(const i of [-1,1]){
    for(let j=0;j<18;j++){
      const x=i*(1.17+j*.505),z=-8.1+rand()*.51;
      b.add('ball','#92918b',x,.257,z,.836,.46+rand()*.417,.744);
      const height=.71+rand()*.65;
      shrub(x,z-.514,i===1 && j<4?.3:height);
      if(j<5)flowers(x,z-.65,.75,4,'');
    }
    // Low distant bushes at the head of the path, below the HUD.
    for(let k=0;k<9;k++)shrub(i*(.9+k*.55),-10.03,1.12);
    tree(i*(mobile?5.19:7.28),-2.86,1.18);
    tree(i*(mobile?6.16:8.96),2.78,1.175);
    tree(i*(mobile?5.58:8.82),9.53,mobile?.92:1.12);
    for(let j=0;j<14;j++){
      const x=(mobile?3.32:5.12)+rand()*2.8,z=rand()*8.1-1.53;
      shrub(i*x,z,.31+rand()*.65);
    }
    for(let j=0;j<11;j++){
      const x=i*((mobile?3.18:4.91)+rand()*1.77);
      flowers(x,1.4+j*.45,.89,5,j%4===0?'purple':j%3?'':'tulip');
    }
    for(let j=0;j<5;j++){
      const x=i*((mobile?2.66:3.58)+j*1.03);
      b.add('soft','#bd773c',x,.51,1.21,.188,.969,.187,0,0,0,woodGrain);
      b.add('tip','#f4bf78',x,1.062,1.21,.257,.19,.26);
      for(const h of [.324,.693])b.add('soft','#db985a',x+i*.515,h,1.21,1.04,.146,.115,0,0,0,woodGrain);
      flowers(x,1.57,.51,3,'#fff7de');
    }
    for(let k=0;k<10;k++){
      const x=i*((mobile?.91:1.38)+k*.55);
      flowers(x,6.92+rand()*.85,.72,5,k%3?'':'tulip');
      if(k%3===0)shrub(x,7.62,.65);
    }
    for(let j=0;j<3;j++)flowers(i*(1.14+rand()*.34),-2.33-j*.89,.597,5,'');
    for(let k=0;k<7;k++){
      const x=i*(3.56+rand()*3),z=rand()*5;
      if(!night)continue;
      b.add('round','#59ecff',x,.68,z,.112,.162,.106,0,0,0,glow);
      b.light(x,.68,z,.75,'#21edff');
    }
  }

  // Low foliage along the frame, with open space around the rabbit and path.
  for(const side of [-1,1]){
    for(let k=0;k<22;k++){
      const x=side*((mobile?1.01:1.22)+.258*k);
      spray(x,.02,7.23+.38*Math.sin(7*k),.39+.18*Math.cos(k*5),x);
      if(k%6===2)b.add('tuft','#b6a288',x,.113,7.48,.55,.43,.51,k);
    }
  }
  // Water tumbles over a rocky shelf in overlapping ribbons.
  for(let j=-4;j<=4;j++){
    const x=2.21+j*.379,y=.512+.12*Math.cos(1.23*j);
    b.add('ball','#938e87',x,j===0?.31:y,-8.67,1.18,1.27,1.32,.36*j);
    if(Math.abs(j)>1){
      b.add('ball','#90a849',x,y+.61,-8.71,1.11,.424,1.21);
      b.add('ball','#8e8b80',x,.394,-7.68,1.033,.889,.825,j);
    }
  }
  for(const i of [-1,1]){
    for(let j=0;j<5;j++){
      const x=2.185+i*(.76+.166*Math.cos(j*1.76)),z=-8.7+j*.404;
      b.add('ball','#868185',x,.49,z,.616,.98+Math.sin(j)*.39,.737,j*.45);
      if(j<3)b.add('ball','#849f42',x,1.03,z,.62,.398,.721,j*.44);
    }
  }
  for(let k=0;k<18;k++){
    const x=rand()*1.22-.85;
    b.add('soft','#bcbc62',x,.026,-8.79-rand(),.54,.061,.57);
  }
  function trail(ax:number,az:number,bx:number,bz:number,n:number,w:number){
    for(let j=0;j<=n;j++){
      const t=j/n, x=ax+(bx-ax)*t+.087*Math.sin(j*.93),z=az+(bz-az)*t;
      b.add('tube','#eabc83',x,.008,z,w,.009+j*.001,w,0,0,j,clay);
      b.add('soft',pick(['#ffdcac','#f6d199','#f3ca90']),x,.014+rand()*.015,z,.56+rand()*.32,.043,.398+rand()*.16,0,0,rand()*.46,clay);
    }
  }
  trail(0,-4.94,-.32,-.35,11,1.47);
  trail(-4,-.25,4,-.27,16,1.13);
  trail(-2.85,-.25,mobile?-2.14:-3.99,6.25,15,1.43);
  if(mobile)trail(-2.14,6.25,.7,11.4,15,1.22);
  for(let k=0;k<44;k++){
    const x=(k%2?1:-1)*(mobile?3.01+rand():3.56+rand()*.89),z=1.34+rand()*4.49;
    if(x>0||z<2.2)bloom(b,x,.162,z,k%3?'#ffedf0':'#ffbe3a',.058);
  }
  // Wind-scattered flowers and stones on the open grass near the path.
  for(let j=0;j<43;j++){
    const x=(mobile?.16:-2.3)+(mobile?2.51:5.73)*(.5+.5*Math.sin(73*j));
    const z=5.65+.975*(.5+.5*Math.cos(43*j));
    if(j%6===0)b.add('tuft','#b5a987',x,.025,z,.204,.114,.167,j);
    else if(j%3===0)b.add('bloom',j%2?'#ffc0c1':'#ffe7ce',x,.045,z,.087,.087,.05,j,-1.42);
    else b.add('blade',j%2?'#99af46':'#cccf55',x,.005,z,.072,.125,.09,j%3-.9,-.34);
  }
  for(let j=0;j<1700;j++){
    const x=rand()*18-9,z=rand()*11-4.47;
    if(Math.abs(x)<1.04 || Math.abs(z+.24)<.61 || x< -2.47 && x> -4.03 && z>0)continue;
    if(j%4)b.add('tip',pick(['#93b344','#d7dc72','#859d42']),x,.064,z,.065,.17,.069,.28);
    else b.add('ball',pick(['#ffeabb','#ffc1b8','#f7a7a3']),x,.03,z,.081,.025,.081);
  }
  // Move the east flower bank and south fence as a group when a zone opens.
  if(zones>1)for(const part of b.parts.values())for(const [matrix] of part.items){
    const e=matrix.elements;
    if(e[12]>(mobile?2.19:2.97) && e[14]>-.25)e[12]+=(zones===4?3:2)*(mobile?1.26:1.81);
    if(zones>=3 && e[14]>5.55)e[14]+=mobile?1.26:1.81;
  }
  // Clear only the planted border beneath furniture, retaining the terrain and paths.
  if(placements.length){
    const sites=placements.map(p=>decorSite(p,mobile,zones));
    for(const part of b.parts.values())part.items=part.items.filter(([matrix])=>{
      const e=matrix.elements;
      return e[13]<0||!sites.some(site=>Math.abs(e[12]-site.x)<site.rx&&Math.abs(e[14]-site.z)<site.rz);
    });
  }
  return b.build();
}

import {pieces} from '../game/decorArt';
import {repair,type Placement} from '../game/layout';

export function decorSite(p:Placement,mobile:boolean,zones:number){
  const d=mobile?1.26:1.81;
  const maxCol=zones===1?2:zones===4?5:4,maxRow=zones>=3?3:2;
  const gx=p.gridX+(p.footprint[0]-1)/2,gz=p.gridZ+(p.footprint[1]-1)/2;
  const col=gx<2?-2.3+(gx-1)*.75:gx>7?maxCol+1.56+(gx-8)*.75:(gx-2)*(maxCol+2)/5-1;
  const row=gz>5?maxRow+1.51+(gz-6)*.75:(gz-2)*(maxRow+1.15)/3-.51;
  return {x:(mobile?.6:.643)+(col-1)*d,z:2.73+(row-1)*d,rx:d*(p.footprint[0]*.36+.19),rz:d*(p.footprint[1]*.36+.19)};
}

export function gardenDecor(input:Placement[]|Record<string,string>,mobile:boolean,zones:number,night:boolean){
  const list=Array.isArray(input)?input:repair(undefined,input,Object.values(input)).list;
  const group=new T.Group(),d=mobile?1.26:1.81;
  for(const p of list){
    const b=new Batch(),id=p.decorId,x=0,z=0;
    const site=decorSite(p,mobile,zones);
    b.shade(0,0,1.36,.91);
    if(id==='flower_bed'){
      for(let j=-3;j<=3;j++){
        b.add('tube',green,j*.18,.33,0,.053,.68,.06);
        bloom(b,j*.18,.68+.11*Math.cos(j*4),0,j%2?'#ffd04c':'#c288f7',.18);
      }
    }else if(id==='garden_lantern'){
      b.add('tube',wood,x,.51,z,.12,1,.12);lantern(b,x,1.14,z,night);
    }else if(id==='mini_pond'){
      b.add('tube','#897e71',x,.1,z,1.38,.19,1.13);
      b.add('tube','#4ccddd',x,.2,z,1.21,.04,.97);
      bloom(b,x+.3,.28,z,'#ffaacc',.13);
    }else if(id==='white_fence'){
      for(let j=-2;j<=2;j++)b.add('soft',cream,x+j*.29,.42,z,.22,.86,.12);
      b.add('block','#fff9dd',x,.38,z,1.6,.15,.15);
    }else if(id==='scarecrow'){
      b.add('tube',wood,x,.64,z,.11,1.28,.11);
      b.add('block','#b15c37',x,.84,z,1.25,.21,.24);
      b.add('ball',cream,x,1.23,z,.59,.56,.54);
      b.add('tube',gold,x,1.49,z,.92,.09,.94);
      b.add('pot',gold,x,1.62,z,.52,.26,.52);
      for(const sign of [-1,1])b.add('ball',wood,x+.12*sign,1.27,z+.25,.08,.11,.07);
    }else if(id==='rose_arch'){
      for(const sign of [-1,1])b.add('tube',wood,x+.62*sign,.6,z,.12,1.3,.12);
      for(let j=0;j<10;j++)bloom(b,x+.64*Math.cos(j*.35),1.27+.63*Math.sin(j*.35),z,'#ff6386',.19);
    }else{
      for(const part of pieces(id,night))b.add(part.shape,part.color,part.x,part.y,part.z,part.w,part.h,part.d,part.a);
      if(night&&['star_light','camp_light','campfire','cloud'].includes(id))b.light(0,.1,0,1.45);
    }
    const item=b.build();
    item.name=p.instanceId;
    item.scale.setScalar(d*.44);
    item.position.set(site.x,0,site.z);
    item.rotation.y=-p.rotation*Math.PI/180;
    group.add(item);
  }
  return group;
}

function eyes(b:Batch,i:number,x:number,y:number,z:number,r:number){
  const iris='#452032';
  b.add('round','#fff4dc',i*x,y,z-.018,r*1.18,r*1.38,r*.53);
  b.add('round',iris,i*x,y+.01,z,r,r*1.33,r*.61);
  b.add('round','#a45231',i*x,y-r*.19,z+r*.19,r*.8,r*.78,r*.24);
  b.add('round','#2d1725',i*x,y+r*.065,z+r*.25,r*.68,r*.83,r*.22);
  b.add('round','#ffffff',i*x-r*.18,y+r*.24,z+r*.35,r*.32,r*.35,r*.13,0,0,0,glow);
  b.add('round','#ffe9bd',i*x+r*.18,y-r*.22,z+r*.313,r*.15,r*.15,r*.1,0,0,0,glow);
}
function facialDetails(head:Batch,gaze:Batch,face:FaceIds,skin:string,boy:boolean){
  const ink='#42252a',iris=irisColors[face.iris];
  const mouth=new Batch(),brows=[new Batch(),new Batch()],smiling=new Batch();
  const w=[.178,.224,.215][face.eyes],h=[.248,.269,.167][face.eyes];
  head.add((['peach','pink','peach','bare'] as const)[face.cheeks],skin,0,1.803,.163,1.57,1.36,1.38);
  for(const i of [-1,1]){
    const x=i*.303,y=1.795,tilt=i*.335;
    // Nest iris and catchlights in the same blinking joint, tangent to the cheek.
    gaze.add('round',ink,x,y,.795,w,h,.086,0,0,tilt);
    gaze.add('round',iris,x+i*.011,y-.015,.821,w*.86,h*.82,.061,0,0,tilt);
    gaze.add('round','#29192a',x+i*.019,y+.013,.841,w*.61,h*.62,.041,0,0,tilt);
    gaze.add('round','#fffcec',x+i*.02-w*.146,y+h*.213,.866,w*.245,w*.269,.016,0,0,tilt,glow);
    if(face.eyes===1)gaze.add('round','#fff4ca',x+i*.02+.033,y-.059,.852,.029,.03,.018,0,0,tilt,glow);
    if(!boy&&face.eyes!==0)gaze.add('round',ink,i*(.303+w*.43),y+h*.25,.795,.063,.021,.024,i*.58);
    smiling.add('arc',ink,x,1.79,.816,.182,.279,.13,pi,0,tilt);
    const brow=brows[i<0?0:1];
    if(face.brows===0)brow.add('arc','#68382d',i*.303,1.985,.776,.143,.154,.123,pi,0,tilt);
    else brow.add('round','#59312a',i*.303,1.984,.775,.179,.038,.035,face.brows===1?0:i*.34,0,tilt);
    if(face.cheeks!==3)for(let n=-1;n<=1;n++){
      const px=.461+.049*n,freckles=face.cheeks===2;
      const py=1.625+(freckles&&n===0?.038:0);
      const z=.163+.69*Math.sqrt(1-(px/.817)**2-((py-1.803)/.68)**2);
      head.add('round',freckles?'#994525':face.cheeks===1?'#ee527a':'#ff8069',i*px,py,z+.005,
        freckles?.027:.023,freckles?.027:.059,.022,freckles?0:-.42,0,i*.55);
    }
  }
  if(face.mouth===0){
    mouth.add('smile','#932b37',0,1.619,.832,.219,.174,.039);
    mouth.add('round','#ff8980',0,1.584,.855,.126,.059,.013);
  }else if(face.mouth===1){
    mouth.add('arc','#8a3434',0,1.617,.836,.211,.239,.18);
  }else{
    mouth.add('round','#8b3338',0,1.616,.834,.087,.102,.033);
    mouth.add('round','#ff8a77',0,1.595,.851,.055,.025,.012);
  }
  function pivot(batch:Batch,x:number,y:number){
    const joint=new T.Group(),geometry=batch.build();
    joint.position.set(x,y,0);
    geometry.position.set(-x,-y,0);
    joint.add(geometry);
    return joint;
  }
  const lips=pivot(mouth,0,1.617);
  const arches=brows.map((b,i)=>pivot(b,i?.303:-.303,1.985));
  const happy=pivot(smiling,0,1.79);
  happy.visible=false;
  return {lips,arches,happy};
}

// Attach face accessories to the head, not the eyelids, and keep the bag off the tool grip.
export function dressAccessories(avatar:Avatar,head:Batch,body:Batch){
  const {glasses,clip,scarf,bag}=avatar.accessories??{};
  if(glasses){
    const frame=colors[glasses.color],height=glasses.style===1?.357:.294;
    for(const i of [-1,1]){
      head.add('ring',frame,i*.302,1.8,.906,.406,height,.919,0,0,i*.235,smooth);
      head.add('soft',frame,i*.661,1.801,.49,.035,.038,.818,0,0,-i*.391,smooth);
      head.add('round',gold,i*.51,1.804,.863,.043,.051,.051);
    }
    head.add('round',frame,0,1.817,.954,.231,.037,.04);
  }
  if(clip){
    const tint=colors[clip.color];
    const x=.613,y=2.069,z=.647;
    head.add('soft',gold,x,y,z,.377,.057,.044,-.38,0,.43,smooth);
    if(clip.style===1){
      for(let k=0;k<6;k++){
        const angle=k*pi/3;
        head.add('round',tint,x+.087*Math.cos(angle),y+.095*Math.sin(angle),
          z+.062-.055*Math.cos(angle),.155,.119,.09,angle,0,.41);
      }
    }else{
      for(const i of [-1,1])head.add('pillow',tint,x+i*.105,y-i*.028,z+.061-i*.055,.22,.204,.1,-.27+i*.45,0,.39);
    }
    head.add('round',gold,x,y,z+.131,.117,.117,.096);
  }
  if(bag){
    const tint=colors[bag.color],moonBag=bag.style===2;
    // Route the strap behind the scarf and over the front pocket.
    body.add('soft','#754b32',scarf?-.107:-.046,scarf?.965:1.019,.473,.075,scarf?.924:1.09,.049,-.858,0,0,smooth);
    body.add('soft','#754b32',-.046,1.019,-.374,.075,1.09,.049,-.858,0,0,smooth);
    body.add('soft','#754b32',.347,1.336,.047,.077,.053,.839,0,.033,0,smooth);
    body.add('soft','#754b32',-.456,.678,0,.115,.073,.82,0,0,0,smooth);
    body.add(moonBag?'round':'pillow',tint,-.439,.682,.318,.543,.47,.331,-.08);
    body.add('pillow',tint,-.439,.743,.455,.486,.222,.1,-.08);
    if(moonBag)body.add('crescent',gold,-.457,.728,.523,.111,.118,.033,0,0,0,smooth);
    else body.add('soft',gold,-.43,.667,.514,.107,.114,.035,0,0,0,smooth);
  }
  if(scarf){
    const tint=colors[scarf.color];
    body.add('pillow',tint,0,1.235,.018,1.028,.243,.961);
    body.add('round',tint,0,1.199,.438,.919,.193,.236,.049);
    body.add('pillow',tint, .32,1.052,.498,.201,.48,.162,.29);
    if(scarf.style===1)body.add('round',tint,.262,1.198,.534,.263,.242,.237);
    else{
      body.add('round','#fff3d5',0,1.208,.508,.837,.043,.112,.049);
      for(const y of [.897,.965])body.add('soft','#fff3d5',.32+(1.052-y)*.28,y,.582,.194,.034,.018,.29,0,0,linen);
    }
  }
}

export const farmerColors={skin:'#ffcfac',hair:'#743b2b',cloth:'#72925d',straw:'#ffca73',bow:'#f76657',boots:'#ffb238'};
export function dressedFarmer(avatar:Avatar=starter,relaxed=false){
  const p=avatar.paletteIds;
  return farmer({skin:tones[p.skin],hair:colors[p.hair],cloth:colors[p.bottom],straw:colors[p.hat],boots:colors[p.shoes]},avatar,relaxed);
}
export function farmer(colorsOverride:Partial<typeof farmerColors>={},avatar:Avatar=starter,relaxed=false){
  const {hair:style,hat:cap,top,bottom,shoes:shoeId}=avatar.partIds;
  const fabric=colors[avatar.paletteIds.top],boy=avatar.bodyId==='boy';
  const {skin,hair,cloth,straw,bow,boots}={...farmerColors,...colorsOverride};
  const b=new Batch(), hairParts=new Batch(undefined,locks), ends=new Batch(undefined,locks);
  const hat=new Batch(), shirt=new Batch(undefined,linen);
  const highlight=new T.Color(hair).lerp(new T.Color('#ffdfac'),.045).getStyle();
  const thread=new T.Color(cloth).lerp(new T.Color('#ffe4ba'),.38).getStyle();
  const trousers:T.Group[]=[],shoes:T.Group[]=[];
  const base=new Batch(), body=new Batch(undefined,linen), gaze=new Batch();
  const legs:T.Group[]=[];
  const reach=relaxed?.605:.337;
  const hands=new Batch(), can=new Batch(), hoe=new Batch(), pouch=new Batch();
  base.shade(0,.08,1.94,1.02,.053);
  // Head and hat are constructed together before adding the torso.
  hairParts.add('round',hair,0,1.94,-.065,1.72,1.57,1.53);
  const expression=facialDetails(b,gaze,avatar.faceIds,skin,boy);
  for(const i of [-1,1]){
    b.add('round',skin,i*.753,1.71,.111,.212,.305,.211);
    // Fine side locks frame the ears; the part line stays below the hat band.
    hairParts.add('lock',hair,i*.699,1.942,.354,.184,boy?.404:.565,.239,i*.16);
    hairParts.add('lock',hair,i*.495,1.795,-.538,.459,boy?.91:1.129,.498,i*.18,0,i*2.69);
    if(boy){
      hairParts.add('round',hair,i*.72,2.02,.27,.24,style===2?.58:.45,.41,i*.24);
      if(style===0){
        for(let n=0;n<3;n++)hairParts.add('lock',n===1?highlight:hair,i*(.105+.218*n),2.213,.663-.047*n,.38,.56-.047*n,.345,i*(.32+n*.12));
        if(cap===3)hairParts.add('lock',hair,i*.34,2.6,.04,.49,.59,.53,pi-i*.72);
      }else if(style===1){
        hairParts.add('lock',hair,i===1?.468:-.123,2.207,.642,.274,i===1?.495:.702,.265,i*.88);
        hairParts.add('lock',highlight,i===1?.591:-.254,2.247,.621,.224,.584,.217,i*.91);
        hairParts.add('round',hair,i===1?.53:-.18,2.212,cap===3?.587:.504,i===1?.62:1.29,.425,.49,-i*.41);
      }else if(style===2){
        for(let n=0;n<3;n++)hairParts.add('lock',n===2?highlight:hair,i*(.102+.18*n),2.187,.749-n*.045,.241,.383+.043*n,.206,i*.295);
        hairParts.add('round',hair,i*.36,2.21,.594,.93,.435,.49);
        hairParts.add('round',hair,i*.687,2.157,.384,.398,.49,.579);
      }else{
        hairParts.add('lock',highlight,i*.318,2.206,.748,.219,.411,.187,i*.68);
        for(let n=0;n<3;n++)hairParts.add('round',hair,i*(.14+.255*n),2.226+.044*Math.cos(n*3),.62-.04*n,.44,.43,.5);
      }
    }else{
      hairParts.add('round',hair,i*.355,2.224,.511,.966,.431,.491,-i*.51);
      hairParts.add('round',hair,i*.161,2.234,.617,.562,.314,.393,-i*.58);
      hairParts.add('lock',hair,i*.37,2.17,.676,.256,.574,.232,i*.79);
      hairParts.add('lock',highlight,i*.195,2.238,.744,.175,.472,.156,i*.73);
      hairParts.add('round',hair,i*.696,2.001,.308,.262,.642,.325,i*.22);
      hairParts.add('round',hair,i*.53,2.24,.59,.58,.128,.21,-i*.58);
    }
    if(cap===3){
      // Overlapping crown sections carry the part through to the back without poking through hats.
      for(let n=0;n<3;n++){
        const offset=i*(.196+n*.188);
        hairParts.add('lock',n===1?highlight:hair,offset,2.391-.127*n,.223-.09*n,
          .423,1.011-.072*n,.425,i*(.24+.123*n),-1.046);
      }
    }
    if(boy||cap!==0)continue;
    hat.add('round',bow,-.92+i*.191,2.568,.649,.478,.331,.276,-i*.36);
    hat.add('soft',bow,-1.11,2.389+i*.067,.559,.638,.149,.104,.45+i*.25);
    hat.add('round','#ffcf68',-.91,2.56,.802,.16,.16,.15);
  }
  if(boy&&cap!==3){
    hat.add('round',straw,0,2.46,-.05,1.83,cap===2?1.21:1.02,1.79);
    hat.add('tube',straw,0,2.398,-.04,1.91,.21,1.97);
    if(cap===0){
      hat.add('round',straw,0,2.334,.777,1.86,.143,1.147,0,.055);
      hat.add('round',straw,0,2.979,-.043,.155,.105,.155);
      for(const i of [-1,1])hat.add('round','#fff4b1',i*.064,2.59,.837,.105,.198,.066,-i*.66);
    }else if(cap===1){
      hat.add('tube',straw,0,2.337,-.04,2.31,.125,2.21);
      hat.add('tube','#73442d',0,2.469,-.04,1.93,.143,1.99);
      hat.add('soft',gold,.38,2.476,.815,.18,.13,.065);
    }else{
      hat.add('tube',straw,0,2.398,-.04,1.926,.281,1.92);
      for(let n=0;n<26;n++){
        const a=n*pi/13;
        hat.add('round',straw,.955*Math.sin(a),2.403,.95*Math.cos(a)-.04,.081,.266,.079);
      }
      hat.add('soft','#ffdda4',.396,2.397,.858,.219,.152,.074,-.08);
    }
  }else if(cap===0){
    hat.add('round',straw,0,2.535,-.06,1.69,1.075,1.69,0,0,0,strawWeave);
    hat.add('brim',straw,0,2.364,-.045,1,1,1);
    hat.add('tube',bow,0,2.568,-.06,1.72,.167,1.72,0,0,0,smooth);
    hat.add('ring','#ff9971',0,2.641,-.06,1.702,1.702,.44,0,pi/2);
    hat.add('ring','#e49d4a',0,2.489,-.06,1.781,1.781,.32,0,pi/2);
  }else if(cap!==3){
    hat.add('round',straw,cap===1?.09:0,2.49,-.04,cap===1?2.01:1.83,cap===1?.64:1.14,1.84,cap===1?.13:0);
    hat.add('tube',straw,0,2.39,-.04,1.8,.2,1.8);
    if(cap===2)hat.add('round','#fff3d8',0,3.06,0,.37,.36,.37);
    else hat.add('round',gold,.16,2.82,0,.18,.12,.18);
  }
  if(!boy&&bottom===2)body.add('pot',cloth,0,.62,0,1.19,.41,.99,pi);
  for(const i of [-1,1]){
    if(!boy&&style===2){
      ends.add('round',hair,i*.667,1.65,-.017,.49,1.1,.98,-i*.12);
      for(let n=0;n<3;n++)ends.add('lock',n===1?highlight:hair,i*(.718+.059*n),1.596,.331-n*.193,.24,1.037+n*.063,.394,i*.131);
      ends.add('round',hair,i*.297,1.624,-.512,.895,1.074,.59);
    }
    if(!boy&&style===3){
      ends.add('lock',hair,i*.933,1.56,-.32,.68,1.17,.77,i*.34);
      ends.add('lock',highlight,i*.999,1.63,-.054,.303,.902,.27,i*.46);
      hairParts.add('round',bow,i*.815,1.95,-.23,.29,.26,.43);
    }
    if(!boy&&style===0){
      for(let k=0;k<5;k++){
        const x=i*(.63+k*.049);
        ends.add('lock',hair,x,1.669-.142*k,.03+k*.05,.341-.019*k,.435,.327,i*.31);
        ends.add('lock',k%2?hair:highlight,x,1.618-.142*k,.141+k*.05,.176-.009*k,.299,.185,i*(k%2?.79:-.72));
      }
      for(const j of [-1,1])ends.add('round',bow,i*.868+j*.095,.993,.369,.24,.147,.123,-j*.38,0,0,linen);
      ends.add('lock',hair,i*.934,.871,.26,.198,.279,.214,i*.415);
    }
    const leg=new Batch(undefined,linen),shoe=new Batch();
    leg.add('pillow',bottom&&!(boy&&bottom===2)?skin:cloth,i*.214,.466,0,.401,.605,.488,0,0,0,bottom&&!(boy&&bottom===2)?smooth:linen);
    if(bottom===0){
      const cuff=new T.Color(cloth).lerp(new T.Color('#fff4dc'),boy?.27:.24);
      leg.add('pillow',cuff.getStyle(),i*.214,.402,0,.427,.108,.516);
    }
    if(bottom===1)leg.add('pillow',cloth,i*.214,boy?.569:.586,0,.419,boy?.344:.297,.525);
    if(boy){
      if(bottom===2){
        leg.add('soft',cloth,i*.413,.517,.051,.166,.233,.354);
        leg.add('soft',cloth,i*.427,.593,.061,.186,.085,.399);
        leg.add('round',gold,i*.439,.553,.242,.05,.05,.04);
      }
      const sole=shoeId===0?'#513833':'#fff3d5';
      shoe.add('pillow',boots,i*.224,shoeId===2?.15:.204,.08,.428,shoeId===2?.172:.35,.557);
      shoe.add('round',boots,i*.224,.17,.31,.423,.279,.45);
      shoe.add('pillow',sole,i*.224,.075,.142,.446,.118,.732);
      if(shoeId!==2){
        shoe.add('soft',shoeId===1?'#fff6d9':'#623c29',i*.224,.337,.074,.44,.084,.57);
        for(let k=0;k<2;k++)shoe.add('soft',shoeId===1?'#fff6d9':gold,i*.224,.244+k*.055,.439-k*.049,.222,.038,.052);
      }else shoe.add('pillow',boots,i*.224,.24,.281,.369,.114,.26);
    }else{
      shoe.add('pillow',boots,i*.231,.19,.111,.435,shoeId?.218:.369,.62);
      shoe.add('round',boots,i*.231,.168,.303,.415,.26,.422);
      if(shoeId===1)shoe.add('soft','#fff5d9',i*.231,.276,.389,.301,.051,.097);
      if(shoeId===2)shoe.add('soft',gold,i*.231,.265,.365,.398,.065,.113);
      shoe.add('pillow',shoeId===1?'#fff6dd':'#ab5d2b',i*.231,.074,.111,.427,.114,.625);
    }
    if(!boy&&shoeId===0){
      shoe.add('pillow',boots,i*.231,.328,.048,.455,.095,.556);
      shoe.add('pillow','#754436',i*.231,.083,.158,.432,.103,.721);
    }
    const pivot=new T.Group(), foot=leg.build();
    pivot.position.y=.53;
    foot.position.y=-.53;
    const boot=shoe.build();
    boot.position.y=foot.position.y;
    boot.scale.set(.94,.95,.94);
    trousers.push(foot);
    shoes.push(boot);
    pivot.add(foot,boot);
    legs.push(pivot);
    shirt.add('pillow',fabric,i*.44,1.044,.089,.306,.373,.369,i*.38);
    shirt.add('pillow',fabric,i*.48,.941,.121,.319,.11,.384,i*.38);
    shirt.add('pillow',new T.Color(fabric).lerp(new T.Color('#ffe9ca'),.24).getStyle(),i*.484,.921,.121,.321,.023,.391,i*.38);
    if(top!==0)shirt.add('pillow',fabric,i*.145,1.232,.317,.303,.116,.094,i*.389);
    if(top===0)body.add('soft',cloth,i*.225,avatar.accessories?.scarf?1.104:1.157,.324,boy?.175:.123,avatar.accessories?.scarf?.312:.438,.086,boy?i*.21:0);
    if(top===0){
      body.add('round',gold,i*.225,1.112,.405,.085,.085,.054);
      body.add('soft',cloth,i*.19,1.124,-.321,.109,.47,.076,-i*.35);
    }
    if(boy&&top===2)shirt.add('soft','#fff7db',i*.155,1.072,.381,.194,.222,.071,-i*.62);
    if(boy&&top===3)shirt.add('pillow',fabric,i*.23,1.004,.266,.29,.575,.217,i*.06);
    if(!boy&&top===2)shirt.add('round',bow,i*.155,1.087,.408,.356,.235,.18,i*.3);
    if(!boy&&top===3)shirt.add('soft','#774830',i*.272,.963,.316,.225,.46,.141,i*.22);
    const palm=i*reach+.08;
    hands.add('round',skin,palm,.954,.598,.225,.26,.235);
    hands.add('round',skin,palm-i*.082,.961,.661,.108,.139,.125);
  }
  shirt.add('pillow',fabric,0,1.039,0,.819,.649,.677);
  if(bottom===1)body.add('pillow',cloth,0,.64,.006,.86,.146,.554);
  if(top===0)body.add('pillow',cloth,0,.814,.013,.846,.105,.686);
  body.add('pillow',cloth,0,top?.688:.739,.007,.843,top?.241:.32,.629);
  if(top===0)body.add('soft',cloth,0,.972,.353,.562,.376,.088);
  if(top===0){
    body.add('pillow',cloth,0,.925,.415,.339,.184,.052);
    for(let n=-3;n<=3;n++)body.add('soft',thread,n*.042,.974,.444,.024,.01,.008);
    for(const i of [-1,1]){
      for(let n=0;n<4;n++)body.add('soft',thread,i*.239,.89+n*.046,.401,.009,.024,.009);
      body.add('round','#fff3cc',i*.225,1.125,.429,.036,.021,.01,0,0,0,smooth);
    }
  }
  if(boy){
    if(top===0){
      body.add('soft','#a96935',0,.9,.48,.388,.153,.047);
      body.add('soft',gold,.09,.982,.49,.071,.165,.051,-.18);
    }
    if(top===1)for(const y of [.883,1.026])shirt.add('pillow','#fff8db',0,y,0,.827,.058,.689);
    if(top===2)for(const y of [.885,.976])shirt.add('round',gold,0,y,.359,.058,.058,.039);
    if(top===3){
      shirt.add('pillow','#fff7dc',0,1.009,.341,.212,.546,.055);
      for(const y of [.912,1.061])shirt.add('round',gold,.165,y,.391,.066,.066,.035);
    }
  }
  const teal='#279b8f';
  can.add('ring',teal,.06,.931,.623,.772,.62,1.55);
  can.add('tube',teal,.247,.65,.72,.573,.537,.573);
  can.add('tube','#0d5052',.247,.927,.72,.484,.024,.484);
  can.add('ring','#82ddbe',.247,.93,.72,.536,.536,1,0,pi/2);
  can.add('tube',teal,.727,.787,.711,.138,.753,.138,-.977);
  can.add('pot','#6bc9a7',1.04,1.005,.71,.34,.19,.335,-.977);
  can.add('crescent',gold,.197,.663,1.014,.129,.129,.12);
  // Tool coordinates share the grip at the centre of the two hands.
  hoe.add('tube','#a96230',.33,.99,.66,.098,1.87,.098,-1.43);
  hoe.add('tube','#f6ba56',1.11,1.10,.66,.142,.15,.142,-1.43);
  hoe.add('soft','#456178',1.19,.947,.66,.15,.39,.39,-.16);
  hoe.add('soft','#b6dbdf',1.16,.755,.66,.155,.084,.414,-.16);
  pouch.add('soft','#f3b558',.09,.92,.66,.58,.59,.16,-.1);
  pouch.add('soft','#fff0c1',.09,.93,.747,.48,.36,.023,-.1);
  pouch.add('tuft','#69a545',.028,.94,.775,.109,.213,.041,.82);
  pouch.add('tuft','#86be46',.158,.969,.775,.121,.223,.041,-.76);
  const grip=new T.Group();
  grip.position.set(.08,.95,.54);
  const tools={can:can.build(),hoe:hoe.build(),pouch:pouch.build()};
  for(const part of [hands.build(),tools.can,tools.hoe,tools.pouch]){
    part.position.copy(grip.position).negate();
    grip.add(part);
  }
  tools.hoe.visible=tools.pouch.visible=false;
  dressAccessories(avatar,b,body);
  const upper=new T.Group(),head=b.build();
  const parts={head,hair:hairParts.build(),hat:hat.build(),shirt:shirt.build(),
    overalls:body.build(),trousers,shoes,hands:grip.children[0],tools};
  const hairTips=new T.Group(),tips=ends.build();
  hairTips.position.y=1.94;
  tips.position.y=-1.94;
  hairTips.add(tips);
  parts.hair.add(hairTips);
  head.add(parts.hair,parts.hat,expression.lips,...expression.arches,expression.happy);
  upper.add(parts.shirt,parts.overalls);
  upper.add(grip);
  // Connect each cuff to its moving hand in torso space.
  const forearms=new Batch();
  for(let i=0;i<2;i++)forearms.add('round',skin,0,0,0,1,1,1);
  const arms=forearms.build();
  upper.add(arms);
  const pair=arms.children[0] as T.InstancedMesh;
  pair.frustumCulled=false;
  const arm=new T.Object3D(), up=new T.Vector3(0,1,0);
  const wrist=new T.Vector3(), cuff=new T.Vector3(), direction=new T.Vector3();
  // In the mirror the right mitten can move independently of the tool grip.
  const handMesh=parts.hands.children[0] as T.InstancedMesh;
  const restHand=relaxed?[2,3].map(i=>{
    const m=new T.Matrix4();
    handMesh.getMatrixAt(i,m);
    return m;
  }):null;
  const waveMatrix=new T.Matrix4(),offsetHand=new T.Matrix4();
  let previousLift=0;
  function followHands(lift=0){
    for(let j=0;j<2;j++){
      const side=j?1:-1;
      wrist.set(side*reach,.004,.058).applyQuaternion(grip.quaternion).add(grip.position);
      cuff.set(side*.5,.943,.138);
      if(j===1&&restHand&&(lift||previousLift)){
        const dx=wrist.x-cuff.x,dy=wrist.y-cuff.y;
        // Swing the wrist around the cuff rather than stretching the arm.
        const x=dx*Math.cos(lift)-dy*Math.sin(lift)-dx;
        const y=dy*Math.cos(lift)+dx*Math.sin(lift)-dy;
        wrist.x+=x;
        wrist.y+=y;
        waveMatrix.makeTranslation(x,y,0);
        restHand.forEach((matrix,index)=>handMesh.setMatrixAt(2+index,offsetHand.multiplyMatrices(waveMatrix,matrix)));
        handMesh.instanceMatrix.needsUpdate=true;
        previousLift=lift;
      }
      direction.subVectors(wrist,cuff);
      arm.position.lerpVectors(cuff,wrist,.5);
      arm.scale.set(.195,direction.length()+.152,.191);
      arm.quaternion.setFromUnitVectors(up,direction.normalize());
      arm.updateMatrix();
      pair.setMatrixAt(j,arm.matrix);
    }
    pair.instanceMatrix.needsUpdate=true;
  }
  followHands();
  const rig=characterRig(base.build(),upper,head,gaze.build(),false);
  // Lift the entire head joint, including the blink pivot and hat, without moving the tool grip.
  rig.neck.position.y+=.184;
  rig.neck.scale.set(1.02,.944,1);
  rig.base.add(...legs);
  liveGeometry(rig.base);
  // Absolute pose weights keep blinking independent of frame rate and interrupted actions.
  let blink=1;
  function emote(focus=0,delight=0,lookDown=0,squint=0){
    const {lips,arches,happy}=expression;
    const tiny=avatar.faceIds.mouth===2;
    lips.scale.set(1-.37*focus+(tiny?1.02:.31)*delight,1-.66*focus+.23*delight,1);
    lips.position.y=1.617+.021*delight-.014*focus;
    arches.forEach((arch,i)=>{
      arch.position.y=1.985+.034*delight-.026*focus;
      arch.rotation.z=(i?1:-1)*(.27*focus-.12*delight);
    });
    const joy=T.MathUtils.smoothstep(delight,.64,.96);
    rig.lids.position.y=1.804-.034*lookDown+.012*delight;
    rig.lids.scale.y=blink*(1-.62*focus-.42*squint)*(1-.97*joy);
    rig.lids.visible=joy<.91;
    happy.visible=joy>.04;
    happy.scale.y=Math.max(.01,joy);
  }
  function update(t:number){
    rig.update(t);
    blink=rig.lids.scale.y;
    emote();
    hairTips.rotation.z=.029*Math.sin(1.84*t-.43)-rig.neck.rotation.z*.42;
    hairTips.rotation.x=.024*Math.sin(1.46*t+.52);
  }
  return {...rig,parts,legs,tools,grip,followHands,update,hairTips,expression,emote};
}

export function companion(id:'pangpond'|'marmalade'){
  const dog=id==='pangpond',fur=dog?'#dd8940':'#ff9940',ivory='#fff0ca';
  const body=new Batch(),tail=new Batch(),feet=new Batch(),shadow=new Batch();
  shadow.shade(0,0,1.35,.84,.045);
  body.add('round',fur,0,.38,-.16,.66,.59,.9);
  body.add('face',fur,0,.76,.18,.95,.82,.86);
  body.add('round',ivory,0,.655,.454,.74,.416,.367);
  body.add('round','#462036',0,.703,.638,.127,.094,.072);
  for(const i of [-1,1]){
    body.add('tip',fur,i*.321,1.084,.152,.382,.431,.328,-i*.29);
    body.add('tip','#ffb798',i*.321,1.078,.25,.248,.293,.19,-i*.29);
    eyes(body,i,.204,.816,.56,.104);
    if(!dog)body.add('round','#b65428',i*.082,1.019,.484,.06,.167,.077,-i*.125);
    for(const j of [-1,1])feet.add('round',ivory,i*.196,.143,-.14+j*.269,.241,.275,.275);
  }
  if(dog){
    body.add('tube','#ffce71',0,1.131,.112,1.19,.07,1.11);
    body.add('round','#ffbe58',0,1.189,.104,.69,.39,.67);
    body.add('tube','#da5139',0,1.201,.12,.699,.077,.698);
  }
  tail.add('round',fur,0,.198,-.12,.199,.636,.222,0,-.56);
  tail.add('round',ivory,0,.466,-.248,.211,.238,.212);
  const base=shadow.build(),trunk=body.build(),wag=tail.build(),legs=feet.build();
  wag.position.set(0,.38,-.49);
  base.add(trunk,wag,legs);
  liveGeometry(base);
  return {base,update(t:number){
    const stretch=dog?0:Math.pow(Math.max(0,Math.sin(t*.62)),6);
    wag.rotation.z=.62*Math.sin(t*(dog?8:2))+.55;
    trunk.rotation.x=stretch*.43;
    trunk.position.y=dog?.046*Math.abs(Math.sin(t*6)):-stretch*.063;
    legs.rotation.x=dog?.132*Math.sin(t*6):0;
    legs.scale.z=1+stretch*.62;
  }};
}

export function bunny(story=false){
  const b=new Batch(), fur='#fff1cf';
  const base=new Batch(), body=new Batch(), gaze=new Batch();
  const feet=new Batch();
  base.shade(0,.05,1.28,.81,.061);
  body.add('round',fur,0,.34,0,.61,.68,.58);
  body.add('round','#fffcdf',0,.32,.17,.415,.49,.32);
  b.add('face',fur,0,.789,.08,.89,.785,.776);
  for(const i of [-1,1]){
    feet.add('round',fur,i*.17,.105,.2,.225,.191,.273);
    body.add('round',fur,i*.237,.336,.222,.178,.263,.179,-i*.42);
    eyes(gaze,i,.164,.884,.421,.098);

  }
  const mouth=story?new Batch():b;
  mouth.add('smile','#6d2534',0,story?0:.781,.47,.109,.096,.03);
  mouth.add('round','#ff9781',0,story?-.015:.766,.488,.052,.03,.019);
  const rig=characterRig(base.build(),body.build(),b.build(),gaze.build(),true);
  const lips=story?mouth.build():null;
  if(lips){
    lips.position.y=.781;
    rig.head.add(lips);
  }
  const hop=new T.Group(), paws=feet.build();
  paws.traverse(o=>o.layers.set(1));
  hop.add(paws,rig.torso);
  rig.base.add(hop);
  liveGeometry(rig.base);
  // The ears belong to the rig in every scene, including interiors.
  const ears=[-1,1].map(side=>{
    const parts=new Batch();
    parts.add('round','#ffe2bc',0,0,0,.257,.686,.28);
    parts.add('round','#ffb6a2',0,-.031,.077,.162,.521,.146);
    const ear=liveGeometry(parts.build());
    ear.position.set(.425*side,.694,.105);
    ear.rotation.z=side*.43;
    rig.head.add(ear);
    return ear;
  });
  return {...rig,hop,ears,lips};
}

// Moving actors and editable plots use their own soft contact shadows. They
// must not leave a silhouette in the cached background when they move.
function liveGeometry(group:T.Group){
  group.traverse(o=>{
    if(o instanceof T.Mesh){
      o.layers.set(1);
      o.castShadow=false;
      o.material.toneMapped=false;
    }
  });
  return group;
}

export function beds(plots:PlotTile[],mobile:boolean,time?:Breeze){
  const b=new Batch(time);
  for(const p of plots){
    const [x,z]=center(p,mobile);
    const d=mobile?1.17:1.695;
    b.shade(x,z,d*1.82,d*1.77,.065);
    b.add('mound',p.tilled?(p.watered?'#814c38':'#be794c'):'#bc844f',x,0,z,d,1,d,0,0,(p.index%4)*pi/2);
    for(let i=0;i<13;i++){
      const dx=Math.sin(i*4.2+p.index)*d*.37,dz=Math.cos(3.71*i+p.index*5)*d*.39;
      if(p.tilled) b.add('ball',p.fertilized?'#ffdc6d':'#8c492c',x+dx,.298,z+dz,.071+i*.005,.063+.033*Math.cos(i),.095,0,0,i);
      else b.add('ball','#87502c',x+dx,.298,z+dz,.097,.068,.087,0,0,i);
      if(!p.tilled && i<8) for(const side of [-1,1]){
        const offset=(i-3.5)*d/8+.033*Math.cos(i*5+p.index);
        const rim=.444+.022*Math.sin(13*i+side*p.index);
        b.add('ball',i%2?'#92b748':'#b7ce58',x+offset,.29,z+side*d*rim,.242,.128,.21,i);
        b.add('ball',i%3?'#91ae45':'#b8c769',x+side*d*rim,.28,z+offset,.198,.122,.24,0,i);
        if(i%3===0)b.add('ball','#8da63d',x+dx,.313,z+dz,.223,.079,.219);
        if(i%2===0)b.add('tip','#648b33',x+offset,.405,z+side*d*.454,.091,.252,.097,.34);
        b.add('blade',i%2?'#91b848':'#b3cb54',x+dx,.255,z+side*d*rim,.11,.204,.13,.87*Math.sin(i),-.23);
        b.add('ball','#90b347',x+side*d*.44,.312,z+dz,.165,.139,.24);
      }
    }
    if(p.watered){
      b.add('tube','#6a7c9f',x+.28,.305,z+.31,.49,.022,.296);
      b.add('round','#f7dcba',x+.175,.321,z+.34,.139,.014,.049);
    }
    if(!p.cropId)continue;
    b.shade(x,z,1.42,1.11,.338);
    const c=CROP_MAP[p.cropId];
    const progress=p.growthDays/getEffectiveGrowDays(p,c);
    produce(b,c.id,p.quality==='golden',progress,mobile,x,z);
  }
  return liveGeometry(b.build());
}
export function center(p:PlotTile,mobile:boolean){
  const d=mobile?1.26:1.81;
  if(p.areaId==='creek')return [(p.col-1)*1.81+2,(p.row-1)*1.81+1.89];
  return [(p.col-1)*d+(mobile?.6:.643), (p.row-1)*d+2.73];
}

import {botanicalParts} from '../game/botany';
import {newModels} from '../game/collection';
// A picked crop uses the same silhouette and palette as its planted counterpart.
function produce(b:Batch,id:string,golden:boolean,progress:number,mobile:boolean,x:number,z:number,showAura=true){
  const c=CROP_MAP[id];
  const size=(mobile?.83:1.13)*(.42+progress*.58);
  if(progress>=1){
    harvestArt(b,c,golden,mobile?.83:1.13,x,z,showAura);
    return;
  }
  if(newModels.has(c.modelId)){
    const stage=progress<=0?0:progress<.5?1:progress<1?2:3;
    const scale=size*.01;
    let top=.31;
    for(const part of botanicalParts(c,stage)){
      b.wind=part.color===c.palette.leaf?'leaf':undefined;
      b.add(id==='jade_melon'?'ball':'round',golden&&part.color===c.palette.primary?gold:part.color,
        x+part.x*scale,.31+part.y*scale,z+part.z*scale,part.w*scale,part.h*scale,part.d*scale,part.angle);
      top=Math.max(top,.31+(part.y+part.h*.5)*scale);
    }
    b.wind=undefined;
    return top;
  }
  b.wind='leaf';
  const count=progress>0?5:2;
  for(let j=0;j<count;j++){
    const a=j*Math.PI*2/count;
    b.add('blade',j%2?c.palette.leaf:'#9bc947',x,.31,z,size*.47,size*.84,size*.63,0,.65,a);
  }
  b.wind=undefined;
  if(progress>=.5)b.add('fruit',c.palette.primary,x,.31+size*.48,z,size*.48,size*.53,size*.48);
}
export function pickedCrop(id:string){return cropModel(id,3)}
export function cropModel(id:string,stage:number,clock?:Breeze,showAura=true){
  const b=new Batch(clock);
  if(stage===0){
    b.add('bud','#ad653b',0,0,0,.65,1,.49,-.58);
    b.add('round','#ffe5aa',.15,-.08,.19,.13,.32,.09,-.5);
  }else produce(b,id,false,stage===1?.23:stage===2?.6:1,false,0,0,showAura);
  const group=b.build();
  return liveGeometry(group);
}
