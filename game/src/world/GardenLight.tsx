import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as T from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

// Orthographic depth is linear. Compare opposite samples so level surfaces
// and sloped ground receive no occlusion, even at a steep camera pitch.
const fragmentShader = `
uniform sampler2D picture;
uniform sampler2D depthMap;
uniform vec2 texel;
uniform float depthRange;
uniform float pixelsPerUnit;
uniform float dusk;
varying vec2 uv0;
float elevation(vec2 offset, float d, float range) {
  float delta=(d-texture2D(depthMap,uv0+offset).r)*depthRange;
  float horizon=delta / sqrt(delta*delta+range*range);
  return horizon * (1.-smoothstep(.35,1.7,abs(delta)));
}
void main(){
  vec3 rgb=texture2D(picture,uv0).rgb;
  float d=texture2D(depthMap,uv0).r;
  float ao=0.;
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  vec2 dir=vec2(cos(noise*3.14),sin(noise*3.14));
  for(int i=0;i<12;i++){
    float radius=.036+float(i)*.021;
    vec2 delta=dir*texel*pixelsPerUnit*radius;
    ao+=max(0.,elevation(delta,d,radius)+elevation(-delta,d,radius)-.065);
    dir=mat2(.362,.932,-.932,.362)*dir;
  }
  ao=clamp(ao/12.,0.,.84);
  rgb*=1.-ao*vec3(.48,.56,.61);
  // Soft light spill from the lower resolution levels. The in-focus base
  // remains at the original resolution; HUD and controls bypass this pass.
  vec3 nearLight=textureLod(picture,uv0,2.35).rgb;
  vec3 wideLight=textureLod(picture,uv0,4.42).rgb;
  vec3 spill=max(vec3(0.),mix(nearLight,wideLight,.57)-mix(.36,.225,dusk));
  rgb+=spill*mix(.23,.42,dusk)*(1.-min(rgb,vec3(1.)));
  rgb+=mix(vec3(.012,.005,.003),vec3(.004,.002,.011),dusk)*(1.-rgb);
  gl_FragColor=vec4(rgb,1.);
  #include <colorspace_fragment>
}
`;

// Cache static colour and depth while the camera rests and characters,
// vegetation and stream animate. Restore depth for correct occlusion by the canopy.
export function GardenLight({night,geometry}:{night:boolean;geometry:T.Group}){
  const dirty=useRef(true);
  const lastCamera=useRef(new T.Vector3());
  useLayoutEffect(()=>{dirty.current=true},[night,geometry]);
  const gl=useThree(s=>s.gl);
  const pass=useMemo(()=>{
    const target=new T.WebGLRenderTarget(1,1,{
      samples:Math.min(gl.capabilities.maxSamples,4),
      minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,
      depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    });
    const uniforms={
      picture:{value:target.texture}, depthMap:{value:target.depthTexture},
      texel:{value:new T.Vector2()}, depthRange:{value:1},pixelsPerUnit:{value:1},dusk:{value:0}
    };
    const material=new T.ShaderMaterial({
      uniforms,fragmentShader,depthTest:false,depthWrite:false,
      vertexShader:`varying vec2 uv0;
        void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    });
    const lit=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
    const composite=new T.ShaderMaterial({
      uniforms:{picture:{value:lit.texture},depthMap:uniforms.depthMap},
      depthFunc:T.AlwaysDepth,
      vertexShader:material.vertexShader,
      fragmentShader:`
        varying vec2 uv0;
        uniform sampler2D picture,depthMap;
        void main(){
          gl_FragColor=texture2D(picture,uv0);
          gl_FragDepth=texture2D(depthMap,uv0).r;
          #include <colorspace_fragment>
        }`,
    });
    return {target,lit,uniforms,material,composite,quad:new FullScreenQuad(material),size:new T.Vector2()};
  },[gl]);
  useLayoutEffect(()=>{
    const old=gl.info.autoReset;
    gl.info.autoReset=false;
    return ()=>{
      gl.info.autoReset=old;
      pass.target.dispose();
      pass.lit.dispose();
      pass.material.dispose();
      pass.composite.dispose();
      pass.quad.dispose();
    };
  },[gl,pass]);
  useFrame(({camera,scene})=>{
    const {target,uniforms,quad,size}=pass;
    gl.getDrawingBufferSize(size);
    const mask=camera.layers.mask;
    const clear=gl.autoClear;
    gl.info.reset();
    try {
      if(lastCamera.current.distanceToSquared(camera.position)>1e-6){
        dirty.current=true;
        lastCamera.current.copy(camera.position);
      }
      if(dirty.current || gl.shadowMap.needsUpdate || target.width!==size.x || target.height!==size.y){
        target.setSize(size.x,size.y);
        pass.lit.setSize(size.x,size.y);
        uniforms.texel.value.set(1/size.x,1/size.y);
        uniforms.depthRange.value=camera.far-camera.near;
        uniforms.pixelsPerUnit.value=camera.zoom*gl.getPixelRatio();
        uniforms.dusk.value=night?1:0;
        scene.traverse(o=>{if(o instanceof T.Light)o.layers.enable(1)});
        camera.layers.set(0);
        gl.setRenderTarget(target);
        gl.render(scene,camera);
        gl.setRenderTarget(pass.lit);
        quad.material=pass.material;
        quad.render(gl);
        dirty.current=false;
      }
      gl.setRenderTarget(null);
      quad.material=pass.composite;
      quad.render(gl);
      gl.autoClear=false;
      camera.layers.set(1);
      gl.render(scene,camera);
    } finally {
      gl.setRenderTarget(null);
      gl.autoClear=clear;
      camera.layers.mask=mask;
    }
  },1);
  return null;
}
