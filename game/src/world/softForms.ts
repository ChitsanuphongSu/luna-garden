import * as T from 'three';

// Preserve a low-poly silhouette while blending the facets on organic surfaces.
export function organic(detail:number,blend:number) {
  const geometry=new T.IcosahedronGeometry(.5,detail);
  const {position,normal}=geometry.attributes;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
  for(let i=0;i<position.count;i+=3){
    a.fromBufferAttribute(position,i);
    b.fromBufferAttribute(position,i+1).sub(a);
    c.fromBufferAttribute(position,i+2).sub(a);
    const face=b.cross(c).normalize();
    for(let j=i;j<i+3;j++){
      n.fromBufferAttribute(position,j).normalize().lerp(face,1-blend).normalize();
      normal.setXYZ(j,n.x,n.y,n.z);
    }
  }
  return geometry;
}

// Five cupped petals, each pinched towards the centre, in one reusable mesh.
export function blossom(segments=10) {
  const pos:number[]=[],indices:number[]=[];
  for(let p=0;p<5;p++){
    const a=p*Math.PI*.4,ca=Math.cos(a),sa=Math.sin(a);
    const first=pos.length/3;
    pos.push(ca*.56,sa*.56,.105);
    for(let i=0;i<segments;i++){
      const t=i*Math.PI*2/segments;
      const x=.53+.49*Math.cos(t)-(i===0?.086:0);
      const y=.39*Math.sin(t)*(.78+.38*Math.cos(t));
      pos.push(x*ca-y*sa,x*sa+y*ca,.23*x*x+.22*Math.abs(y));
      indices.push(first,first+1+i,first+1+(i+1)%segments);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function hatBrim(){
  const curve=[[.71,.065],[.81,.058],[.92,.032],[1.04,-.016],[1.18,-.049],[1.222,-.026],[1.232,.015],[1.19,.041],[1.05,.062],[.92,.102],[.78,.139],[.71,.065]];
  const geo=new T.LatheGeometry(curve.map(([r,h])=>new T.Vector2(r,h)),48);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    pos.setY(i,pos.getY(i)+.068*x*x-.035*x*z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Colour blush directly on the face, without separate, hard-edged cheek pieces.
export function face(blush='#ff8366',strength=.79){
  const geo=new T.SphereGeometry(.5,56,36);
  const pos=geo.attributes.position, colors:number[]=[];
  const warm=new T.Color(blush),base=new T.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const cheek=Math.exp(-(((Math.abs(x)-.30)/.094)**2+((y+.119)/.062)**2));
    base.setRGB(1,1,1).lerp(warm,z>0?strength*cheek:0);
    colors.push(base.r,base.g,base.b);
    pos.setX(i,x*(1+.044*Math.exp(-(((y+.16)/.13)**2))));
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}
// A curled tip and fuller root make overlapping locks read as one cut.
export function lock(){
  const geo=new T.SphereGeometry(.5,16,12);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const t=.5-p.getY(i);
    const taper=1.11-.86*t*t;
    p.setXYZ(i,p.getX(i)*taper,p.getY(i),p.getZ(i)*taper+.15*t*t-.042);
  }
  geo.computeVertexNormals();
  return geo;
}
