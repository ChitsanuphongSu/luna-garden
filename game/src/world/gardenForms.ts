import * as T from 'three';

function mesh(points:number[], triangles:number[], colors:number[]=[]){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  if(colors.length)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  return geo;
}

// A folded blade with a pale midrib. Origin at the base so clusters can fan out.
export function blade(){
  const points:number[]=[],colors:number[]=[],indices:number[]=[];
  const widths=[.035,.27,.44,.49,.405,.322,.16,.009];
  widths.forEach((w,j)=>{
    const t=j/7;
    for(const u of [-1,-.075,0,.075,1]){
      const k=points.length/3;
      points.push(u*w+.06*t*t,t-.12*t**4,.32*t*t-.24*w*Math.abs(u));
      const v=.54+.57*t+(u===0?.39:u>0?.055:0);
      colors.push(v*(.82+.33*t),v,.89*v);
      if(j && u!==-1) indices.push(k-6,k-5,k,k-6,k,k-1);
    }
  });
  return mesh(points,indices,colors);
}

// Uneven perimeter rings form a sloping cut of earth with a level planting area.
export function mound(){
  const pts=[0,.296,0],idx:number[]=[],colors=[.82,.78,.76];
  const n=32;
  for(const [radius,height,shade] of [[.29,.296,1],[.417,.295,1],[.456,.255,.9],[.501,.036,.64],[.493,0,.52]]){
    const start=pts.length/3;
    for(let j=0;j<n;j++){
      const a=Math.PI*2*j/n,x=Math.cos(a),z=Math.sin(a);
      const r=(radius+.008*Math.sin(33*j+height*17))/Math.pow(x**10+z**10,.1);
      pts.push(r*x,height+.012*Math.sin(7.6*j+radius*23),r*z);
      const v=shade*(1+.106*Math.cos(j*37.3+height*10));
      colors.push(v,v*shade**.24,v*shade**.38);
      const k=start+j,l=start+(j+1)%n;
      if(start===1)idx.push(0,l,k);
      else idx.push(k-n,l-n,k,k,l-n,l);
    }
  }
  return mesh(pts,idx,colors);
}

export function shingle(){
  const outline=new T.Shape();
  outline.moveTo(-.5,-.49);
  outline.lineTo(.19,-.49);
  outline.bezierCurveTo(.6,-.47,.6,.47,.19,.49);
  outline.lineTo(-.5,.49);
  outline.closePath();
  const geo=new T.ExtrudeGeometry(outline,{depth:.14,bevelSize:.023,bevelThickness:.028,bevelSegments:2,curveSegments:6});
  return geo.center().rotateX(-Math.PI/2);
}
