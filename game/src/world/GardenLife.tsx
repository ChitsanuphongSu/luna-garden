import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {Color,InstancedMesh,Object3D} from 'three';

export function GardenLife({night,rain,mobile,density}:{night:boolean;rain:boolean;mobile:boolean;density:number}){
  const ref=useRef<InstancedMesh>(null);
  const part=useMemo(()=>new Object3D(),[]);
  const tint=useMemo(()=>new Color(),[]);
  useFrame(({clock})=>{
    const mesh=ref.current;
    if(!mesh)return;
    mesh.count=0;
    const t=clock.elapsedTime;
    function add(c:string,x:number,y:number,z:number,w:number,h:number,d:number,roll=0,yaw=0){
      part.position.set(x,y,z);
      part.scale.set(w,h,d);
      part.rotation.set(0,yaw,roll,'YXZ');
      part.updateMatrix();
      mesh!.setMatrixAt(mesh!.count,part.matrix);
      mesh!.setColorAt(mesh!.count++,tint.set(c));
    }
    const edge=mobile?3.08:5.4;
    if(rain){
      for(let j=0;j<density*12;j++){
        const u=(t*1.2+j*.618)%1;
        if(u>.32)continue;
        const x=edge*Math.sin(39*j+1),z=2.7+3.8*Math.cos(j*16);
        for(const side of [-1,1])add('#bce5ff',x+side*u*.51,.33+7*u*(.32-u),z,.018,.035,.019,-side*.6);
      }
    }else if(night){
      for(let j=0;j<density*8;j++){
        const x=(j%2?1:-1)*(edge-.56+Math.sin(j*19+t*.57)*1.04);
        const r=.026+.015*Math.sin(t*2+j);
        add('#fff496',x,1+.56*Math.sin(j+t*.88),2+4*Math.sin(j*3.7+t*.14),r,r,r);
      }
    }else{
      for(let j=0;j<density*2;j++){
        const x=(j%2?1:-1)*(edge+.55*Math.sin(t*.87+j));
        const y=1.05+.27*Math.sin(t*2+j*5)+.07*Math.sin(t*6);
        const z=3.7+2.5*Math.sin(j*9+t*.41);
        const a=.69+.63*Math.sin(19*t+j);
        add('#61394c',x,y,z,.026,.036,.126);
        for(const side of [-1,1]){
          add(j%2?'#ffad32':'#7cdafa',x+side*.108*Math.cos(a),y+.108*Math.sin(a),z-.05,.118,.023,.104,side*a);
          add('#fff2be',x+side*.075*Math.cos(a),y+.075*Math.sin(a),z+.069,.083,.022,.068,side*a);
        }
      }
      const u=(t+12)%19;
      if(u<6){
        const x=(u/3-1)*(edge+2),y=2.7+.32*Math.sin(u*2),z=-3+.48*u;
        add('#fdedc3',x,y,z,.17,.105,.104);
        add('#754335',x+.13,y+.065,z,.085,.08,.089);
        add('#ffb538',x+.21,y+.054,z,.067,.038,.035);
        const a=Math.sin(12*u)*.83;
        for(const side of [-1,1])add('#976043',x-.03,y+.17*Math.sin(a),z+side*.17*Math.cos(a),.21,.041,.106,side*a,-Math.PI/2);
      }
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  });
  return <instancedMesh ref={ref} args={[undefined,undefined,96]} layers-mask={2} frustumCulled={false}>
    <icosahedronGeometry args={[1,1]}/><meshBasicMaterial toneMapped={false}/>
  </instancedMesh>;
}
