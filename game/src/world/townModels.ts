import {decorate} from './festival';
import {brook} from './townWater';
import {townHouse} from './townArchitecture';
import * as T from 'three';
import {Batch,bloom,lantern,glow,grass} from './models';
import {doors,bridges,type Door} from '../game/village';
import type {Season} from '../game/types';

const pi=Math.PI,wood='#955536',gold='#ffbe35',cream='#ffe4ae';
function flower(b:Batch,x:number,z:number,color:string,r=.23){
  b.add('ball','#679043',x,r*.52,z,r*2.2,r*1.5,r*2);
  for(let j=0;j<3;j++)bloom(b,x+Math.sin(j*4)*r*.63,r*1.21,z+Math.cos(j*4)*r*.57,color,r*.39);
}
function lamp(b:Batch,x:number,z:number,night:boolean){
  b.add('tube',wood,x,.7,z,.12,1.4,.12);
  b.add('soft','#dcaf82',x,.22,z,.38,.44,.38);
  lantern(b,x,1.55,z,night);
  if(night)b.light(x,.17,z+.2,2.5);
}
function awning(b:Batch,x:number,z:number,color:string){
  for(const sign of [-1,1])b.add('tube',wood,x+sign*1.11,.92,z,.09,1.84,.09);
  for(let j=-3;j<=3;j++){
    const c=j%2?color:'#ffeed4';
    b.add('soft',c,x+j*.36,1.95,z,.38,.095,1.43,0,.29);
    b.add('soft',c,x+j*.36,1.68,z+.69,.38,.32,.1);
  }
  b.add('soft',wood,x,.36,z,2.4,.72,1);
  for(let k=0;k<39;k++)b.add('ball',['#ff5141','#ffc240','#8cbd40'][Math.floor(k/13)],x+(Math.floor(k/13)-1)*.78+Math.sin(k*4)*.27,.79+.1*Math.sin(k*3),z+.33*Math.cos(k),.27,.28,.25);
}
function shelves(b:Batch,x:number,z:number){
  b.add('block',wood,x,1,z,1.65,2,.34);
  for(let i=0;i<3;i++){
    b.add('block','#e1a368',x,.18+i*.61,z+.19,1.72,.1,.42);
    for(let j=0;j<8;j++)b.add('block',['#ab5156','#4d9799','#ffbd54','#88a758'][(j+i)%4],x-.68+j*.19,.45+i*.61,z+.22,.16,.41+.1*Math.sin(j*i),.24);
  }
}
function notice(b:Batch,x:number,z:number){
  b.add('soft',wood,x,1.16,z,2.55,1.66,.32);
  for(let j=-1;j<=1;j++){
    b.add('block',cream,x+j*.7,1.17,z+.2,.54,.87,.05,.13*j);
    b.add('ball','#c14036',x+j*.7,1.54,z+.25,.11,.11,.1);
    for(let k=0;k<3;k++)b.add('block','#bb8f67',x+j*.7,1.3-k*.16,z+.24,.33,.034,.025);
  }
}
// Bake fixed facade details into two neighbourhoods before sightline()
// creates scene-local materials. Keep textured, translucent and moving
// parts on their original transforms (notably the mill and water wheel).
export function batchFacades(plaza:T.Group){
  const sets=new Map<string,T.InstancedMesh[]>();
  plaza.updateMatrixWorld(true);
  for(const house of plaza.children){
    if(!house.name||house.name==='wheel')continue;
    for(const piece of house.children){
      if(!(piece instanceof T.InstancedMesh)||!piece.instanceColor||piece.userData.ownedMaterial)continue;
      const mat=piece.material;
      if(Array.isArray(mat)||mat.transparent||mat.userData.localGrain)continue;
      const id=[house.position.x<0,piece.geometry.id,mat.id,piece.castShadow,piece.receiveShadow,piece.layers.mask].join('/');
      if(!sets.has(id))sets.set(id,[]);
      sets.get(id)!.push(piece);
    }
  }
  const part=new T.Matrix4(),world=new T.Matrix4(),color=new T.Color();
  for(const pieces of sets.values()){
    if(pieces.length<2)continue;
    const first=pieces[0];
    const draw=new T.InstancedMesh(first.geometry,first.material,pieces.reduce((n,p)=>n+p.count,0));
    draw.castShadow=first.castShadow;
    draw.receiveShadow=first.receiveShadow;
    draw.layers.mask=first.layers.mask;
    let slot=0;
    for(const piece of pieces){
      for(let i=0;i<piece.count;i++){
        piece.getMatrixAt(i,part);
        piece.getColorAt(i,color);
        draw.setMatrixAt(slot,world.multiplyMatrices(piece.matrixWorld,part));
        draw.setColorAt(slot++,color);
      }
      piece.removeFromParent();
      piece.dispose();
    }
    plaza.add(draw);
  }
  return plaza;
}

export function village(night:boolean,season:Season,clock={value:0},event?:string,joined=false,compact=false){
  let seed=907;
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
  const b=new Batch(clock),group=new T.Group();
  const ground=season==='WINTER'?'#cce2e0':season==='AUTUMN'?'#ccad55':'#abca59';
  b.add('block',ground,0,-.14,0,80,.28,70,0,0,0,grass);
  const paths:number[][]=[];
  function lane(points:number[][],w=1.5){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[a,c]=points[i],n=Math.ceil(Math.hypot(a-x,c-z)/.46);
      for(let j=0;j<=n;j++){
        const px=x+(a-x)*j/n,pz=z+(c-z)*j/n;
        paths.push([px,pz,w]);
        b.add('tube',j%3?'#eaba87':'#edc191',px,.018+rnd()*.008,pz,w,.03,w);
        for(let k=0;k<2;k++)b.add(compact?'paver':'soft',rnd()<.5?'#f1c999':'#f6d1a7',px+(rnd()-.5)*w*.72,.04,pz+(rnd()-.5)*.46,.46,.036,.32,rnd()*.02,0,rnd()*1.7);
      }
    }
  }
  lane([[0,15],[0,0],[1,-5],[2,-9],[6,-10],[-5,-10],[-10,-8],[-14,-7],[-14,0],[-13,7],[-9,10],[0,10],[7,10],[11,8],[15,7],[14,0],[15,-4],[13,-7],[6,-7],[6,-4],[0,0]],1.78);
  lane([[-14,0],[-7,1],[0,0],[7,0],[14,0]]);
  lane([[-13,7],[-6,7],[0,3],[7,7],[11,8]]);
  lane([[-8,1],[-9,-3],[-8,-5],[-9,-8]]);
  lane([[-8,-5],[-5,-3],[0,0],[-2.5,-6]]);
  lane([[6,-4],[9,-2],[10,0],[9,4],[7,7]]);
  for(const d of doors)lane([[d.x,d.z-1],[d.x,d.z+.6]]);
  b.add('tube','#c38e68',0,.05,0,8.35,.08,8.35);
  for(let i=0;i<7;i++){
    const r=4-i*.48,n=Math.floor(2*pi*r/.58);
    for(let j=0;j<n;j++){
      const a=(j+.5*(i%2))*2*pi/n;
      b.add(compact?'paver':'soft',['#efc699','#efbc92','#ecc39e','#f4d1a4'][j%4],r*Math.sin(a),.083,Math.cos(a)*r,.6,.12,.47,0,0,a);
    }
  }
  for(const [r,h,y,c] of [[3.65,.23,.21,'#e4b68a'],[3.25,.31,.42,cream],[2.89,.08,.55,'#45d7db'],[1.28,.62,.82,'#ce9a67'],[1.75,.18,1.21,gold]] as const)
    b.add('tube',c,0,y,0,r,h,r,0,0,0,c==='#45d7db'?glow:undefined);
  for(let i=0;i<8;i++){
    const a=i*pi/4;
    b.add('tube','#99f4ff',Math.cos(a)*.83,.87,Math.sin(a)*.83,.083,.68,.083,0,0,0,glow);
    b.add('ball','#e1ffff',Math.cos(a)*.83,.62,Math.sin(a)*.83,.24,.09,.22);
  }
  b.add('crescent','#ffbe33',0,2.42,0,1.07,1.07,1.32,.46,0,0,night?glow:undefined);
  if(event)decorate(b,season,night,event==='birthday',joined);
  if(night)b.light(0,2.36,.45,4.2);
  for(const x of [-2.6,2.6])for(const z of [-1.95,1.95]){
    lamp(b,x,z,night);
    b.add('soft','#c87d41',x,.46,z+.57,1.47,.15,.48);
    for(const s of [-1,1])b.add('block',wood,x+s*.55,.28,z+.57,.11,.4,.28);
    flower(b,x*.75,z,'#fffce6',.34);
  }
  for(const [x,z] of [[-10.3,-4],[-9,2],[-10,8],[-3,9],[3,9],[9,6],[8,-8],[-2,-9],[13,2],[-16,-4]]){
    lamp(b,x,z,night);
    for(const s of [-1,1]){
      b.add('block',wood,x+s*.96,.39,z,.14,.79,.14);
      for(const h of [.29,.61])b.add('block','#d6904a',x+s*.5,h,z,1,.13,.09);
      for(let i=0;i<4;i++)flower(b,x+s*(.2+i*.32),z+.32,i%2?'#fff2cb':'#ff789c',.22);
    }
  }
  // Paired stone piers, brass lamps and low rails frame the south entrance.
  for(const side of [-1,1]){
    const x=side*1.48;
    for(let k=0;k<4;k++)b.add('soft',k%2?'#deaa7a':'#fad099',x,.23+k*.3,10.92,.83-k*.043,.295,.78);
    b.add('soft',cream,x,1.28,10.92,1,.19,.91);
    lantern(b,x,1.79,10.92,night);
    for(let i=0;i<4;i++){
      const px=x+side*(1.05+i*1.15);
      b.add('soft',wood,px,.43,10.92,.17,.87,.17);
      b.add('tip',cream,px,.94,10.92,.25,.21,.25);
      for(const y of [.3,.68])b.add('soft','#c78446',px-side*.575,y,10.92,1.18,.127,.109);
    }
  }
  const movingWater=brook(b,night,clock);
  for(const z of bridges)for(let j=-5;j<=5;j++){
    const y=.18+.26*Math.cos(j*.3),x=11.3+j*.32;
    b.add('soft',j%2?'#c87b40':'#eaac68',x,y,z,.34,.16,1.96,0,0,0);
    for(const s of [-1,1]){
      if(j%2){
        b.add('block',wood,x,y+.27,z+s*.91,.13,.69,.13);
        b.add('soft',cream,x,y+.664,z+s*.91,.185,.085,.185);
        if(Math.abs(j)===5)lantern(b,x,y+.94,z+s*.91,night);
      }
      b.add('soft','#c57c47',x,y+.6,z+s*.91,.37,.12,.15,-.23*Math.sin(j*.3));
    }
  }
  for(let j=-5;j<=5;j++){
    b.add('ball','#9a959a',11.3+j*.45,1.24,-12.62,1.25,3+Math.cos(j)*.51,1.24);
    b.add('tuft','#669442',11.3+j*.45,2.95,-12.7,1.05,.7,1.24);

  }
  for(const d of doors){
    const {x,z,id}=d;
    if(night)b.light(x,.47,z+.25,3.6,'#ff8f27');
    if(id==='garden'){
      for(const sign of [-1,1])for(let k=0;k<5;k++){
        const px=x+sign*1.68,pz=z-.3-k*.73;
        b.add('soft',wood,px,.37,pz,.14,.7,.14);
        if(k<4)for(const h of [.23,.49])b.add('soft','#cb884c',px,h,pz-.35,.12,.118,.76);
      }
      for(let i=0;i<9;i++){
        const a=x-1+i%3,c=z-3+Math.floor(i/3);
        b.add('soft','#995a3c',a,.14,c,.94,.22,.94);
        b.add('ball',['#e77224','#a6c645','#ffe8ce'][i%3],a,.39,c,.52,.43,.51);
        b.add('blade','#529140',a,.66,c,.26,.55,.32,.47);
      }
      for(let j=0;j<=16;j++){
        const t=j*pi/16;
        b.add('ball','#548334',x+.99*Math.cos(t),1+1.04*Math.sin(t),z,.48,.5,.46);
        bloom(b,x+.98*Math.cos(t),1.1+1.03*Math.sin(t),z+.22,j%2?'#fff1d4':'#ff8b9b',.13);
      }
      for(const s of [-1,1])b.add('block',wood,x+s, .54,z,.2,1.08,.2);
    }else if(id==='hall'){
      const hall=new Batch();
      hall.add('soft',wood,0,.17,-1.61,4.35,.32,2.84);
      for(const sign of [-1,1]){
        for(const depth of [-.48,-2.61]){
          hall.add('block',wood,sign*1.73,1.43,depth,.24,2.57,.25);
          hall.add('soft',cream,sign*1.73,.46,depth,.4,.47,.4);
        }
        for(let j=0;j<5;j++)for(let k=0;k<7;k++){
          const r=j*.48;
          hall.add('shingle',j%2?'#438467':'#507f58',sign*(r+.23),3.52-r*.55,-3.1+k*.5,.72,.6,.54,sign===1?-.51:pi+.51);
        }
        hall.add('soft','#d99149',sign*1.19,2.9,.21,2.89,.19,.19,-sign*.51);
        lantern(hall,sign*1.65,1.94,-.02,night);
      }
      hall.add('block',wood,0,2.55,0,4.4,.2,.3);
      hall.add('crescent',gold,0,2.96,.14,.3,.3,.3,.34,0,0,glow);
      notice(hall,0,-.48);
      hall.add('soft','#bd3d2b',-1.79,.96,.28,.67,.66,.5);
      hall.add('soft','#ffb545',-1.79,1.29,.28,.74,.12,.56);
      hall.add('block','#451e16',-1.79,1.06,.55,.43,.08,.056);
      hall.add('soft',wood,1.31,.62,.24,.84,.13,.56);
      for(const s of [-1,1])hall.add('block',wood,1.31+s*.3,.37,.24,.09,.58,.32);
      for(let i=-3;i<=3;i++)hall.add('tip',i%2?'#ffd450':'#93be55',i*.37,2.37,-.02,.31,.37,.11,pi);
      const pavilion=hall.build();pavilion.name=id;pavilion.position.set(x,0,z);pavilion.scale.set(1,.89,.83);pavilion.rotation.y=.15;group.add(pavilion);
    }else{
      group.add(townHouse(d,night));
      if(id==='shop'){
        awning(b,8.62,-3.25,night?'#76519e':'#f8b638');
        for(const side of [-1,1]){
          const x=8.62+side*.65;
          b.add('tube',wood,x,1.32,-2.6,.035,.45,.035);
          b.add('ball',night?'#ffe599':'#e77b57',x,1.15,-2.6,.29,.38,.29);
          if(night)b.light(x,.12,-1.91,1.62);
        }
        for(const sign of [-1,1]){
          b.add('soft',wood,8.62+sign*.64,.33,-2.11,1.19,.53,.7);
          for(let j=-2;j<=2;j++)flower(b,8.62+sign*.64+j*.21,-2.11,sign>0?'#ff8caa':'#ffd75b',.18);
        }
        lantern(b,7.44,1.43,-2.69,night);
        lantern(b,9.78,1.43,-2.69,night);
      }
      if(id==='ruang'){
        for(const s of [-1,1])for(let j=0;j<4;j++)
          b.add('tube',j%2?gold:wood,x+s*1.37,.23+j*.21,z+.53,.74-j*.08,.21,.74-j*.08);
      }
      if(id==='may'){
        for(const sign of [-1,1])b.add('block',wood,x-2+sign,.77,z+.7,.08,1.5,.08);
        b.add('block',cream,x-2,1.39,z+.7,2.1,.05,.05);
        for(let i=0;i<3;i++)b.add('soft',['#ffffe8','#9dc0f5','#ffbbcd'][i],x-2.61+i*.59,1.11,z+.7,.49,.67,.08);
      }
      if(id==='library')shelves(b,x+1.93,z-.36);
      if(id==='win'){
        const wheel=new Batch();
        for(let j=0;j<12;j++){
        const a=j*pi/6;
        wheel.add('block',wood,Math.sin(a)*.56,Math.cos(a)*.56,0,.13,1.09,.27,-a);
        wheel.add('block','#d69254',Math.sin(a),Math.cos(a),0,.58,.17,.57,-a);
        }
        const pivot=wheel.build();
        pivot.name='wheel';pivot.position.set(x+1.34,.96,z-.23);group.add(pivot);
      }
    }
    lamp(b,x-1.43,z+.12,night);
    for(let i=0;i<8;i++)flower(b,x+(i%2?1:-1)*(1.35+rnd()),z+rnd()*.69,['#ff88af','#ffdf6d','#fff1ce'][i%3]);
  }
  // Southern market counter. Keep the crossing and the lanes free.
  awning(b,2.5,8.55,night?'#639c92':'#87ac41');
  lantern(b,3.58,1.33,9.08,night);
  for(let k=-2;k<=2;k++){
    const x=2.5+k*.36;
    b.add('tube','#b84642',x,.93,9.02,.26,.34,.26);
    b.add('tube',k%2?cream:gold,x,1.14,9.02,.29,.1,.29);
    b.add('soft',cream,x,.94,9.15,.17,.13,.02);
  }
  // Layered orchard edge with alternating flowering crowns and evergreens.
  const petals=season==='AUTUMN'?'#fd9960':season==='WINTER'?'#f9f3ff':night?'#df8bfa':'#ffadc2';
  for(let i=0;i<1600;i++){
    const x=rnd()*42-21,z=rnd()*33-17;
    if(Math.abs(x-2.5)<1.6&&Math.abs(z-8.55)<1.05)continue;
    if(Math.abs(x-11.3)<1.45 || Math.hypot(x,z)<4.4 || doors.some(d=>Math.abs(d.x-x)<2.38 && z>d.z-4 && z<d.z+1.2) ||
      paths.some(([a,c,w])=>(a-x)**2+(c-z)**2<(w*.6)**2))continue;
    if(Math.abs(x)<1.35 && z>10)continue;
    if(z>11.4 && z<14 && Math.abs(x)>2 && i%2===0){
      for(let j=0;j<4;j++)flower(b,x+Math.sin(j*4)*.6,z+Math.cos(j*4)*.42,j%2?'#ffd7e5':'#ff7aa1',.3);
    }
    if((Math.abs(x)>18.7 || z< -12.7 || z>14.2) && i%3===0){
      const pink=i%4!==0,scale=.82+.32*rnd(),h=1.86+rnd()*.65;
      b.shade(x,z,4,3.3);
      b.add('pot',wood,x,h*.5,z,.44,h,.47);
      for(const side of [-1,1])b.add('tube',wood,x+side*.36,h*.82,z,.22,1.32,.24,-side*.72);
      b.wind='tree';
      if(!pink && i%8===0){
        for(let k=0;k<3;k++)b.add('tip',season==='WINTER'?'#bcded5':['#447562','#5a9874','#83ae73'][k],x,h-.37+k*.82,z,2.92-k*.62,2.26,2.92-k*.62);
      }else for(let j=0;j<7;j++){
        const a=j*2.4,r=j===6?0:scale*(.75+rnd()*.41);
        const px=x+r*Math.cos(a),pz=z+r*Math.sin(a),py=h+(j===6?1.36:.34+rnd()*.66);
        const tint=pink?(j===6?(night?'#f6bfff':'#ffe3e6'):j%3?petals:season==='WINTER'?'#d9e3ff':'#ff899e'):(j%2?'#649735':'#a4c754');
        b.add(pink?'crown':'tuft',tint,px,py,pz,1.83*scale,1.52*scale,1.88*scale,a,.26,a);
        if(pink)for(let k=0;k<3;k++)bloom(b,px+.38*Math.sin(k*4),py+.53*scale,pz+.45*scale+.19*Math.cos(k*4),k?'#fff6e8':petals,.12+.057*rnd());
      }
      b.wind=undefined;
    }else{
      b.shade(x,z,1.2,.9);
      b.wind='flower';
      if(i%6===0){
        for(let j=-1;j<=1;j++){
          const h=.34+rnd()*.35,px=x+j*.21;
          b.add('tube','#50864a',px,h*.5,z,.032,h,.028);
          b.add('blade','#86bc48',px+.07,h*.41,z,.12,.39,.14,-.71);
          bloom(b,px,h,z,['#ffa6bd','#ffd55c','#fffbd6','#c79afd'][Math.floor(i/6)%4],.13);
        }
      }else if(i%3===0)flower(b,x,z,['#fff5ed','#ff8eaf','#ffce43','#cdb3ff'][i%4],.14+rnd()*.2);
      else b.add('ball',i%2?'#84ae3f':'#69993e',x,.16,z,.76,.33+rnd()*.46,.74);
      b.wind=undefined;
    }
  }
  const fireflies=new Batch();
  if(night)for(let i=0;i<96;i++){
    const x=rnd()*35-17,z=rnd()*24-12,y=.32+rnd();
    fireflies.add('ball','#ffef70',x,y,z,.066,.077,.066,0,0,0,glow);
    fireflies.light(x,y,z,.56,'#ffb427');
  }
  if(night){
    const lights=fireflies.build();
    for(const mesh of lights.children){
      if(!(mesh instanceof T.InstancedMesh))continue;
      const mat=mesh.material.clone();
      mat.onBeforeCompile=(shader:T.WebGLProgramParametersWithUniforms)=>{
        shader.uniforms.fireTime=clock;
        shader.vertexShader='uniform float fireTime;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          vec3 p=instanceMatrix[3].xyz;
          float phase=fireTime*1.51+p.x*2.1+p.z;
          vec3 drift=vec3(.29*sin(phase*.59),.19*sin(phase),.22*cos(phase*.71));
          transformed*=.68+.32*sin(phase*1.61);
          transformed+=inverse(mat3(instanceMatrix))*drift;
          #include <project_vertex>
        `);
      };
      mesh.material=mat;
      mesh.userData.ownedMaterial=true;
    }
    group.add(lights);
  }
  const terrain=b.build(compact?12:0);
  for(const mesh of terrain.children)if(mesh instanceof T.InstancedMesh && movingWater.includes(mesh.material))mesh.userData.ownedMaterial=true;
  group.add(terrain);
  return group;
}

export {room} from './townRooms';
