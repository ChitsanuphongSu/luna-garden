import * as T from 'three';

// NPC skeletons still animate independently. Once Three has updated their
// world matrices, pack repeated opaque parts into shared draws. The crowd
// sits at the scene origin, so this pass needs no extra parent inverse.
export function crowd(roots:T.Group[]){
  const group=new T.Group();
  const parts=new Map<string,T.InstancedMesh[]>();
  const batches=new Map<T.InstancedMesh,T.InstancedMesh>();
  const draws:T.InstancedMesh[]=[];
  const fabrics=new Map<T.InstancedMesh,T.InstancedBufferAttribute>();
  for(const root of roots){
    group.add(root);
    root.traverse(part=>{
      if(!(part instanceof T.InstancedMesh) || !part.instanceColor || part.castShadow)return;
      const mat=part.material;
      // Preserve sorting for translucent details and local coordinates for fabrics.
      if(Array.isArray(mat)||mat.transparent)return;
      const idle=mat.userData.idleSource;
      if(part.userData.ownedMaterial && idle===undefined)return;
      const key=part.geometry.id+':'+(idle===undefined?mat.id:'idle'+idle)+':'+part.receiveShadow;
      if(!parts.has(key))parts.set(key,[]);
      parts.get(key)!.push(part);
    });
  }
  for(const sources of parts.values()){
    if(sources.length<2)continue;
    const first=sources[0],capacity=sources.reduce((n,m)=>n+m.instanceMatrix.count,0);
    const draw=new T.InstancedMesh(first.geometry,first.material,capacity);
    const source=first.material as T.Material;
    if(source.userData.localGrain){
      // Moving from actor space to world space must not slide the texture
      // across a walking resident. Keep the original basis for the grain.
      const basis=new T.InstancedBufferAttribute(new Float32Array(capacity*16),16).setUsage(T.DynamicDrawUsage);
      draw.geometry=first.geometry.clone();
      draw.geometry.setAttribute('grainBasis',basis);
      fabrics.set(draw,basis);
      const mat=source.clone();
      mat.customProgramCacheKey=()=>source.customProgramCacheKey()+'-crowd';
      mat.onBeforeCompile=(shader,renderer)=>{
        source.onBeforeCompile(shader,renderer);
        shader.vertexShader='#define CROWD_GRAIN\nattribute mat4 grainBasis;\n'+shader.vertexShader;
      };
      draw.material=mat;
    }
    draw.instanceMatrix.setUsage(T.DynamicDrawUsage);
    draw.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
    draw.receiveShadow=first.receiveShadow;
    draw.layers.set(1);
    draw.frustumCulled=false; // Town culls whole residents before this pass.
    draws.push(draw);
    group.add(draw);
    for(const part of sources){
      part.layers.disableAll();
      batches.set(part,draw);
    }
  }
  const local=new T.Matrix4(),world=new T.Matrix4();
  function append(part:T.Object3D){
    if(!(part instanceof T.InstancedMesh))return;
    const draw=batches.get(part);
    if(!draw)return;
    const basis=fabrics.get(draw);
    for(let i=0;i<part.count;i++){
      if(basis)basis.copyAt(draw.count,part.instanceMatrix,i);
      part.getMatrixAt(i,local);
      draw.setMatrixAt(draw.count,world.multiplyMatrices(part.matrixWorld,local));
      draw.instanceColor!.copyAt(draw.count++,part.instanceColor!,i);
    }
  }
  group.updateMatrixWorld=function(force){
    T.Group.prototype.updateMatrixWorld.call(this,force);
    for(const draw of draws)draw.count=0;
    for(const root of roots)root.traverseVisible(append);
    for(const draw of draws){
      draw.visible=draw.count>0;
      if(!draw.visible)continue;
      const basis=fabrics.get(draw);
      if(basis)basis.needsUpdate=true;
      draw.instanceMatrix.needsUpdate=true;
      draw.instanceColor!.needsUpdate=true;
    }
  };
  return {group,dispose:()=>draws.forEach(draw=>{
    if(fabrics.has(draw)){
      draw.geometry.dispose();
      (draw.material as T.Material).dispose();
    }
    draw.dispose();
  })};
}
