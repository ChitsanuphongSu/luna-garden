import * as T from 'three';

// Shared, seeded noise with mipmaps keeps small grain stable on narrow screens.
const data=new Uint8Array(128*128);
let state=239;
for(let i=0;i<data.length;i++){
  state=state*16807%2147483647;
  data[i]=state%256;
}
const noise=new T.DataTexture(data,128,128,T.RedFormat);
noise.wrapS=noise.wrapT=T.RepeatWrapping;
noise.magFilter=T.LinearFilter;
noise.minFilter=T.LinearMipMapLinearFilter;
noise.generateMipmaps=true;
noise.needsUpdate=true;

const patterns={
  // Actor-space grain follows the skeleton. Fade individual threads before they alias.
  linen:`
    vec2 weave=vec2(p.x+p.z*.64,p.y)*182.;
    vec2 visibility=1.-smoothstep(vec2(.7),vec2(3.),fwidth(weave));
    float crossing=dot(visibility,cos(weave)*vec2(.048,.055));
    float thread=grain(p.xy*vec2(.42,1.6)+p.z*.13);
    float folds=sin(p.x*23.+p.y*5.+sin(p.y*10.))*smoothstep(.19,.49,abs(p.x));
    diffuseColor.rgb*=1.+crossing+thread*.15+.061*folds;
    diffuseColor.rgb+=vec3(.015,.011,.007)*smoothstep(.25,.49,localPoint.y);`,
  locks:`
    float sweep=localPoint.x+localPoint.y*localPoint.y*.27+localPoint.z*.11;
    float strand=grain(vec2(sweep*.66,localPoint.y*.023));
    float ribbons=sin(39.*sweep+2.*sin(9.*sweep))*(1.-smoothstep(.015,.069,fwidth(sweep)));
    float sheen=exp(-pow(abs(localPoint.y-.12+.045*sin(sweep*9.))*7.,2.));
    diffuseColor.rgb*=.93+.18*localPoint.y+strand*.19+.05*ribbons;
    diffuseColor.rgb+=vec3(.059,.036,.021)*sheen*(.91+.27*ribbons+strand*.34);`,
  loam:`
    vec2 uv=(p.xz+p.y*.41)*.11;
    float v=grain(uv)*.26+grain(uv*.35)*.23+grain(uv*4.)*.19;
    diffuseColor.rgb*=1.+v*vec3(.91,1.12,1.19);`,
  clay:`
    vec2 uv=(p.xz+p.y*vec2(.4,.68))*.052;
    diffuseColor.rgb*=1.+grain(uv)*.125+grain(uv*5.)*.132;`,
  timber:`
    vec2 uv=p.xy+vec2(.28,.62)*p.z;
    uv.y+=.018*sin(uv.x*9.)+.021*grain(uv*.056);
    float line=grain(uv*vec2(.022,.36));
    diffuseColor.rgb*=1.+.34*line+.1*grain(uv*.24);`,
  straw:`
    float r=length(localPoint.xz);
    float thread=r*93.-localPoint.y*51.;
    float warp=sin(atan(localPoint.x,localPoint.z)*48.+sin(thread));
    diffuseColor.rgb*=.97+.064*sin(thread)+.046*warp+.093*grain(p.xz*.33);`,
  turf:`
    vec2 uv=p.xz*.024;
    float v=grain(uv*.24)*.34+grain(uv)*.16+grain(uv*5.)*.13+grain(uv*16.)*.13;
    diffuseColor.rgb*=1.+vec3(1.46,.89,.58)*v;`
};
export function finish(name:keyof typeof patterns){
  const mat=new T.MeshStandardMaterial({roughness:.95,vertexColors:name==='loam'});
  mat.userData.localGrain=true;
  mat.customProgramCacheKey=()=>name;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.surfaceNoise={value:noise};
    const vars='varying vec3 p, localPoint;\n';
    shader.vertexShader=vars+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      localPoint=position;
      #ifdef CROWD_GRAIN
        p=(grainBasis*vec4(position,1.)).xyz;
      #else
        p=(instanceMatrix*vec4(position,1.)).xyz;
      #endif
      `);
    shader.fragmentShader=vars+`
      uniform sampler2D surfaceNoise;
      float grain(vec2 coord){return texture2D(surfaceNoise,coord).r-.5;}
    `+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+patterns[name]);
  };
  return mat;
}
