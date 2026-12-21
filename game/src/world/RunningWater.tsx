import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';

// Parameter v tracks travel time. A quadratic drop stretches the same painted
// streaks as they accelerate, from the flat upper pool to the splash zone.
const vertex = `
  varying vec2 coord;
  uniform float time;
  void main(){
    coord=uv;
    vec3 p=position;
    #ifdef CASCADE
      float u=uv.x, v=1.-uv.y;
      float drop=max(0.,(v-.32)/.68);
      float ripple=sin(31.*u+time*2.)*.021+cos(15.*u-time*3.)*.015;
      p.x=2.19+(u-.5)*(1.34+.13*drop)+ripple*drop;
      p.y=1.09+ripple-1.08*drop*drop;
      p.z=-9.68+min(v,.32)*6.825+.62*drop+ripple;
      coord.y=v;
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`;
const fragment = `
  varying vec2 coord;
  uniform float time;
  uniform vec3 tint,lightColor;
  const float tau=6.283185;
  void main(){
    #ifdef CASCADE
      float x=coord.x, y=coord.y;
      float lane=floor(x*15.);
      float phase=y*1.42-time*(1.14+.15*sin(lane*12.))+lane*3.74;
      float glint=smoothstep(.73,1.,sin(tau*phase));
      float streak=1.-smoothstep(.035,.21,abs(fract(15.*x)-.5));
      float curl=exp(-250.*pow(abs(y-.39),2.));
      float shade=.83+.13*sin(lane*8.32)+.06*sin(x*58.-time);
      float white=.08+.33*curl+.57*glint*streak+.55*smoothstep(.82,1.,y);
      gl_FragColor=vec4(mix(tint*shade,lightColor,min(1.,white)),1.);
    #else
      vec2 p=(coord-.5)*vec2(20.,-2.90);
      vec2 delta=p-vec2(2.19,-.36);
      float radius=length(delta*vec2(.76,1.));
      float waves=sin(radius*19.-time*5.+.45*sin(p.x*11.));
      float rings=smoothstep(.6,1.,waves)*max(0.,1.-radius*.75);
      float band=floor(p.y*8.);
      float drift=p.x*.83+time*(.29+.08*sin(band*41.))+band*13.73;
      float angle=sin(5.*p.x+time*2.+band);
      float flash=smoothstep(.67,.96,sin(drift*tau));
      flash*=1.-smoothstep(.026,.124,abs(fract(p.y*8.)-.5+.18*angle));
      float sheen=.5+.24*sin(4.*p.x+time*1.4+band)+.24*cos(9.*p.y+time);
      gl_FragColor=vec4(mix(tint,lightColor,min(1.,rings+flash)),.11+.15*sheen+.49*rings+.43*flash*sheen);
    #endif
    #include <colorspace_fragment>
  }
`;
const cascade={CASCADE:1};
const ambientCount=20, count=52;

export function RunningWater({night,rain,reduced}:{night:boolean;rain:boolean;reduced:boolean}){
  const foam=useRef<T.InstancedMesh>(null);
  const falls=useRef<T.ShaderMaterial>(null);
  const river=useRef<T.ShaderMaterial>(null);
  const particle=useMemo(()=>new T.Object3D(),[]);
  const uniforms=useMemo(()=>({
    time:{value:0},
    tint:{value:new T.Color(night?'#649bf6':'#62c5de')},
    lightColor:{value:new T.Color(night?'#d2eeff':'#fafff5')},
  }),[night]);
  const initialized=useRef(false);
  useFrame(({clock})=>{
    if(!foam.current || (reduced && initialized.current)) return;
    const t=reduced?0:clock.elapsedTime*(rain?1.23:1);
    // Fiber merges uniforms into each mounted material. Animate those live
    // instances rather than the input objects, including after a light change.
    if(falls.current)falls.current.uniforms.time.value=t;
    if(river.current)river.current.uniforms.time.value=t;
    for(let j=0;j<count;j++){
      const phase=(t*(.81+.072*(j%7))+j*.618)%1;
      const x=1.49+1.4*((j*.38197)%1);
      if(j<ambientCount){
        const r=.12+.038*Math.sin(j*14+t*4);
        particle.position.set(x,.086+.027*Math.cos(5*t+j),-6.88+.094*Math.sin(j*8+t*3));
        particle.scale.set(1.48*r,r,1.23*r);
      }else{
        const r=.012+.025*(1-phase);
        const height=4*phase*(1-phase)*(.09+.23*Math.abs(Math.sin(j*27)));
        particle.position.set(x+phase*.23*Math.sin(j*7),.07+height,-6.89+.45*phase);
        particle.scale.set(r,r*(1+Math.abs(2*phase-1)),r);
      }
      particle.updateMatrix();
      foam.current.setMatrixAt(j,particle.matrix);
    }
    foam.current.instanceMatrix.needsUpdate=true;
    initialized.current=true;
  });
  return <>
    <mesh layers-mask={2} frustumCulled={false}>
      <planeGeometry args={[1,1,30,22]}/>
      <shaderMaterial ref={falls} defines={cascade} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} side={T.DoubleSide}/>
    </mesh>
    <mesh layers-mask={2} position={[0,.036,-6.52]} rotation-x={-Math.PI/2}>
      <planeGeometry args={[20,2.90]}/>
      <shaderMaterial ref={river} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} transparent depthWrite={false}/>
    </mesh>
    <instancedMesh layers-mask={2} ref={foam} args={[undefined,undefined,count]} frustumCulled={false}>
      <icosahedronGeometry args={[1,1]}/>
      <meshStandardMaterial color={night?'#8ccfff':'#caf7fc'} emissive={night?'#779bdc':'#507780'} roughness={.63}/>
    </instancedMesh>
  </>;
}
