import {MathUtils,Vector3,MeshStandardMaterial,Mesh,type Group} from 'three';
import type {Point} from './gardenCollision';

// The orthographic camera faces -Z, with camera-right along +X.
// Move the camera and the HTML hit layer together without a React render per frame.
export function follow(){
  let x=0,z=0;
  return (pos:Point,dt:number,mobile:boolean,reduced:boolean)=>{
    x=MathUtils.damp(x,reduced?0:MathUtils.clamp((pos.x+1.48)*(mobile?.19:.28),0,mobile?.68:1.08),5,dt);
    z=MathUtils.damp(z,reduced?0:MathUtils.clamp((pos.z-1.91)*.35,-.86,.39),5,dt);
    return {x,z};
  };
}

// Dither only foreground fragments overlapping the gardener in view space.
// Preserve the original material hooks for wind, soil and foliage, and never
// alter shared materials on another model or in the wardrobe.
export function softenCover(group:Group,focus:Vector3){
  const patched=new Set<MeshStandardMaterial>();
  group.traverse(mesh=>{
    if(!(mesh instanceof Mesh) || !(mesh.material instanceof MeshStandardMaterial) || mesh.material.transparent)return;
    const source=mesh.material;
    const material=mesh.userData.ownedMaterial?source:source.clone();
    if(patched.has(material))return;
    patched.add(material);
    const compile=source.onBeforeCompile;
    const key=source.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-garden-cover';
    material.onBeforeCompile=(shader,renderer)=>{
      compile.call(material,shader,renderer);
      shader.uniforms.gardener={value:focus};
      shader.fragmentShader='uniform vec3 gardener;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        vec3 offsetToFarmer = -vViewPosition - gardener;
        if(offsetToFarmer.z > .42){
          float mask=1.-smoothstep(.29,.55,length(offsetToFarmer.xy*vec2(1.,.72)));
          if(fract(dot(floor(gl_FragCoord.xy),vec2(.754877,.56984))) < .72*mask) discard;
        }
      `);
    };
    mesh.userData.ownedMaterial=true;
    mesh.material=material;
  });
  return group;
}
