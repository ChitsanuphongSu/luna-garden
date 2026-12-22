import * as T from 'three';
import {Batch,glow,bloom} from './models';
import {bridges} from '../game/village';
import type {Breeze} from './gardenMotion';

// Both surfaces sample the same downstream clock. Distance increases as
// the water falls, then continues along +Z below the spray.
function water(clock:Breeze,fall:boolean,night:boolean){
  const mat=new T.MeshStandardMaterial({roughness:.48,metalness:.04});
  mat.customProgramCacheKey=()=>`brook-${fall}-${night}`;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.brookClock=clock;
    shader.vertexShader='varying vec3 brook;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      brook=(instanceMatrix*vec4(position,1.)).xyz;
    `);
    shader.fragmentShader='varying vec3 brook; uniform float brookClock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float bank=brook.x-11.3;
      float flow=${fall?'2.8-brook.y':'brook.z+14.5'};
      float phase=flow-brookClock*${fall?'3.72':'0.71'};
      float ripple=sin(phase*6.+sin(4.*bank+flow))*sin(phase*11.+cos(bank*7.));
      ${fall?`
        float thread=sin(bank*32.+.18*sin(phase*7.));
        diffuseColor.rgb*=.89+.17*thread;
        diffuseColor.rgb+=vec3(.34,.61,.69)*smoothstep(.43,.97,thread*ripple);
      `:`
        diffuseColor.rgb*=.7+.28*abs(bank)+.12*ripple;
        float glint=smoothstep(.76,.98,ripple);
        diffuseColor.rgb+=vec3(.19,.46,.56)*glint;
        ${night?`
          float nearBridge=min(abs(brook.z),min(abs(brook.z-8.),abs(brook.z+7.)));
          float pool=exp(-abs(nearBridge-1.12)*1.24)*smoothstep(.24,1.29,abs(bank));
          diffuseColor.rgb+=vec3(1.,.43,.12)*pool*(.5+.45*ripple);
        `:''}
      `}
    `);
  };
  return mat;
}

export function brook(b:Batch,night:boolean,clock:Breeze){
  const stream=water(clock,false,night),falls=water(clock,true,night);
  b.add('block',night?'#266fa7':'#48d9d5',11.3,.09,11,2.68,.09,48,0,0,0,stream);
  for(let i=-6;i<=6;i++){
    const x=11.3+i*.194;
    const top=2.77+.064*Math.cos(i*1.62);
    b.add('soft',i%3?'#6bd7ea':'#91eeec',x,top/2,-11.82,.262,top,.36,0,-.096,0,falls);
    b.add('bud','#cefffa',x,top,-11.98,.34,.15,.47);
    for(let j=0;j<2;j++)b.add('bud',j?'#8de0ee':'#edffff',x,.29-j*.09,-11.43+j*.33+.12*Math.sin(i),.55,.39,.66);
  }
  for(const side of [-1,1]){
    for(let k=0;k<4;k++){
      const x=11.3+side*(1.5+k*.27);
      b.add('ball','#787e8b',x,.93,-11.88+k*.23,1.04,2.89-k*.49,1.13);
      b.add('tuft','#739947',x,2.35-k*.26,-11.87+k*.23,1.13,.48,1.12);
    }
    for(let i=0;i<29;i++){
      const z=i*.91-10.56;
      if(bridges.some(v=>Math.abs(z-v)<1.19))continue;
      const x=11.3+side*(1.36+.07*Math.cos(i));
      b.add('ball',i%2?'#81958e':'#ad9d91',x,.14,z,.59,.42+.18*Math.sin(i),.93);
      for(let k=-2;k<=2;k++)b.add('blade','#89b84a',x+k*.079,.42,z,.16,.71+.27*Math.sin(i+k),.14,-k*.31);
      if(i%3===0)bloom(b,x,.65,z,side>0?'#ff9db6':'#fff6c5',.17);
      if(i%4===0){
        b.add('tube','#6fb361',x-side*.46,.166,z,.62,.044,.49);
        bloom(b,x-side*.46,.215,z,'#ff82b4',.17);
      }
    }
  }
  if(night)for(const z of bridges)for(const side of [-1,1])for(const dir of [-1,1]){
    for(let k=0;k<5;k++)b.add('soft','#ffcc73',11.3+side*(1.07+.09*Math.sin(k)),.153,z+dir*(1.13+k*.14),.32-k*.047,.014,.038,0,0,0,glow);
  }
  return [stream,falls];
}
