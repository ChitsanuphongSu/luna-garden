import * as T from 'three';

// Three attenuates finite lights to zero at their radius. Skip the full
// standard-material BRDF outside it, keeping every lantern and its falloff.
// Match both ends together so a changed shader chunk falls back to stock.
export const localLights=T.ShaderChunk.lights_fragment_begin.replace(
  /(getPointLightInfo\( pointLight, geometryPosition, directLight \);[\s\S]*?RE_Direct\([^;]+;)/,
  `if(pointLight.distance==0. || distance(pointLight.position,geometryPosition)<pointLight.distance){
    $1
  }`
);

// Orthographic view. Compare the projected pixel with both actors, but
// only cut scenery standing closer to the camera on the ground plane.
export function sightline(plaza:T.Group,compact=false){
  const targets=[new T.Vector3(),new T.Vector3()];
  const copies=new Map<T.Material,T.Material>();
  plaza.traverse(mesh=>{
    if(!(mesh instanceof T.InstancedMesh))return;
    const source:T.Material=mesh.material;
    if(!copies.has(source)){
      // Wind and water already own scene-local uniforms. Preserve their compile hooks.
      const copy=mesh.userData.ownedMaterial?source:source.clone();
      const compile=source.onBeforeCompile.bind(source);
      const key=source.customProgramCacheKey();
      // Matte scenery needs diffuse lantern light. Keep the full specular
      // response on water, smooth finishes and directional sunlight.
      const matte=compact&&source instanceof T.MeshStandardMaterial&&source.roughness>=.85;
      const lights=matte?localLights.replace(
        /(getPointLightInfo\( pointLight,[\s\S]*?)RE_Direct\([^;]+;/,
        '$1reflectedLight.directDiffuse += saturate(dot(geometryNormal,directLight.direction)) * directLight.color * BRDF_Lambert(material.diffuseContribution);'
      ):localLights;
      copy.customProgramCacheKey=()=>key+'-sightline'+(matte?'-matte':'');
      copy.onBeforeCompile=(shader,renderer)=>{
        compile(shader,renderer);
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',lights);
        shader.uniforms.actors={value:targets};
        shader.vertexShader='varying vec3 scenery;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          scenery=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        `);
        shader.fragmentShader=`
          varying vec3 scenery;
          uniform vec3 actors[2];
          float cover(vec3 actor,vec2 radius){
            vec3 delta=scenery-actor;
            if(delta.z<0.04 || delta.y< -0.28) return 0.;
            vec2 offset=(mat3(viewMatrix)*delta).xy/radius;
            return (1.-smoothstep(.66,1.,dot(offset,offset)))*smoothstep(.04,.32,delta.z);
          }
        `+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          float opening=max(cover(actors[0],vec2(1.16,1.29)),cover(actors[1],vec2(.67,.76)));
          if(opening>0. && opening>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))) discard;
        `);
      };
      copies.set(source,copy);
    }
    mesh.material=copies.get(source)!;
    mesh.userData.ownedMaterial=true;
  });
  return (player:T.Vector3,pet:T.Vector3)=>{
    targets[0].copy(player).y+=.84;
    targets[1].copy(pet).y+=.43;
  };
}
