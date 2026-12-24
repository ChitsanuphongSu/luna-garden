import * as T from 'three';

export type WindKind='tree'|'flower'|'leaf'|'planter';
export type Breeze={value:number};

// Use one travelling gust in garden coordinates. Connected petals, stamens and
// stems share the same field. Blade displacement vanishes at its own base.
export function windMaterial(source:T.Material,kind:WindKind,time:Breeze){
  const material=source.clone();
  // Match the linear lighting of the garden render target on the live layer.
  material.toneMapped=false;
  const weight={
    tree:'0.095 * smoothstep(0.5,4.2,wp.y)',
    flower:'0.105 * min(wp.y,0.9) * smoothstep(0.,0.28,wp.y)',
    planter:'0.028',
    leaf:'0.13 * length(instanceMatrix[1].xyz) * position.y * position.y'
  }[kind];
  material.customProgramCacheKey=()=>source.customProgramCacheKey()+kind;
  material.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile(shader,renderer);
    shader.uniforms.gardenTime=time;
    shader.vertexShader='uniform float gardenTime;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec3 wp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      float phase=gardenTime*1.65-dot(wp.xz,vec2(.74,.41));
      float wave=.72*sin(phase)+.28*sin(phase*1.71+wp.y*.9);
      float bend=(${weight})*(.72+.28*sin(phase*.38))*wave;
      vec4 mvPosition=vec4(wp,1.);
      mvPosition.xyz+=bend*vec3(1.,-.13*wave,.37);
      mvPosition=viewMatrix*mvPosition;
      gl_Position=projectionMatrix*mvPosition;
      vColor.rgb*=mix(vec3(.78,.66,.71),vec3(1.,.98,.99),smoothstep(-.5,.41,position.y));
    `);
  };
  return material;
}

// Transform groups around their actual joint rather than scaling the entire
// character. Feet stay planted and the can travels with the farmer's hands.
function joint(part:T.Group,pivotY:number){
  const pivot=new T.Group();
  pivot.position.y=pivotY;
  part.position.y=-pivotY;
  part.traverse(o=>{if(o instanceof T.Mesh)o.layers.set(1)});
  pivot.add(part);
  return pivot;
}

export function characterRig(base:T.Group,body:T.Group,head:T.Group,eyes:T.Group,bunny:boolean){
  const torso=joint(body,bunny?.15:.5);
  const neck=joint(head,bunny?.55:1.33);
  const lids=joint(eyes,bunny?.884:1.804);
  head.add(lids);
  if(!bunny){
    // Hat, mouth and eyelids share the same upward resting angle.
    head.rotation.x=-.60;
    head.position.y+=1.84*(1-Math.cos(.6));
    head.position.z=1.84*Math.sin(.6);
  }

  body.add(neck);
  base.add(torso);
  // Darken the underside of rounded forms where they meet the next piece.
  torso.traverse(o=>{
    if(!(o instanceof T.InstancedMesh))return;
    const source=o.material as T.Material;
    const material=source.clone();
    material.toneMapped=false;
    material.customProgramCacheKey=()=>source.customProgramCacheKey()+'idle';
    material.onBeforeCompile=(shader,renderer)=>{
      source.onBeforeCompile(shader,renderer);
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vColor.rgb*=mix(vec3(.80,.69,.68),vec3(1.,.97,.96),smoothstep(-.5,.31,position.y));
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight+=vec3(.012,.005,.004);
        #include <opaque_fragment>
      `);
    };
    // The idle shader is identical for pieces cloned from this source.
    // Keep ownership local, but allow the plaza renderer to group them.
    material.userData.idleSource=source.id;
    o.material=material;
    o.userData.ownedMaterial=true;
  });
  function update(t:number){
    const breath=Math.sin(t*(bunny?3.42:1.94)+(bunny?.7:0));
    const glance=Math.pow(Math.max(0,Math.sin(t*.86+(bunny?0:1.23))),4);
    const blink=(t+(bunny?1.66:.43))%(bunny?3.37:4.11);
    const close=1-T.MathUtils.smoothstep(Math.abs(blink-.14),.024,.125);
    lids.scale.y=1-.935*close;
    torso.scale.y=1+breath*(bunny?.042:.018);
    torso.rotation.x=torso.rotation.y=0;
    torso.rotation.z=(bunny?.021:.014)*Math.sin(t*1.28);
    neck.rotation.set(.024*breath-.046*glance,
      (bunny?.17:-.115)*glance+.024*Math.sin(t*1.1),
      (bunny?-.116:.052)*glance+.014*breath);
  }
  return {base,head,torso,neck,lids,update};
}
