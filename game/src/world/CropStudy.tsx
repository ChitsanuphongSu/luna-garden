import {useReducedMotion} from '../game/preferences';
import {Color,InstancedMesh,Object3D} from 'three';
import {CROP_MAP} from '../game/data';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {cropModel,release} from './models';

type Reveal='rare'|'legendary';
function Petals({id,legendary}:{id:string;legendary:boolean}){
  const mesh=useRef<InstancedMesh>(null);
  const dummy=useMemo(()=>new Object3D(),[]);
  const count=legendary?44:22;
  useLayoutEffect(()=>{
    const {primary,secondary,accent}=CROP_MAP[id].palette;
    for(let i=0;i<count;i++)mesh.current!.setColorAt(i,new Color([primary,secondary,accent,'#ffdf91','#ffb9df'][i%5]));
    mesh.current!.instanceColor!.needsUpdate=true;
  },[id,count]);
  useFrame(({clock})=>{
    const t=clock.elapsedTime;
    if(t>=2.7){mesh.current!.visible=false;return}
    for(let i=0;i<count;i++){
      const u=Math.max(0,t-.16-(i%7)*.054);
      const a=i*2.4+u*.63;
      const radius=.16+(1-Math.exp(-u*2.6))*(.46+.11*(i%6));
      dummy.position.set(radius*Math.cos(a),.84+u*(1.08+i%8*.23)-1.51*u*u,radius*Math.sin(a));
      const r=Math.max(0,Math.min(1,u*7,(2.2-u)*2))*(.054+.012*(i%5));
      dummy.scale.set(r,r*.46,r*.24);
      dummy.rotation.set(i+u*3,a,u*4+i);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i,dummy.matrix);
    }
    mesh.current!.instanceMatrix.needsUpdate=true;

  });
  return <instancedMesh ref={mesh} args={[undefined,undefined,count]} frustumCulled={false}>
    <icosahedronGeometry args={[.5,0]}/><meshBasicMaterial/>
  </instancedMesh>;
}

function Specimen({id,angle,reduced,reveal}:{id:string;angle:number;reduced:boolean;reveal?:Reveal}){
  const clock=useMemo(()=>reduced?undefined:{value:0},[reduced]);
  const plant=useMemo(()=>{
    const model=cropModel(id,3,clock);
    model.traverse(o=>o.layers.set(0));
    return model;
  },[id,clock]);
  useEffect(()=>()=>release(plant),[plant]);
  const {size,camera}=useThree();
  useLayoutEffect(()=>{
    camera.zoom=Math.min(size.width,size.height)/1.62;
    camera.position.set(0,3.9,8);
    camera.lookAt(0,.89,0);
    camera.updateProjectionMatrix();
  },[camera,size]);
  useFrame(({clock:timer})=>{
    const t=timer.elapsedTime;
    if(clock)clock.value=t;
    if(!reveal||reduced)return;
    const remaining=Math.max(0,1-t/(reveal==='legendary'?1.6:1.05))**3;
    camera.zoom=Math.min(size.width,size.height)/(1.62+remaining*2.3);
    camera.updateProjectionMatrix();
    plant.rotation.y=angle-remaining*(reveal==='legendary'?Math.PI*2:Math.PI);
    plant.position.y=.12*Math.sin(t*4)*Math.exp(-t*1.8);
  });
  return <primitive object={plant} rotation-y={angle}/>;
}

export default function CropStudy({id,reveal}:{id:string;reveal?:Reveal}){
  const [angle,turn]=useState(-.24);
  const drag=useRef<number|null>(null);
  const reduced=useReducedMotion();
  return <>
    <div className="h-[min(42dvh,340px)] touch-none cursor-grab active:cursor-grabbing"
      onPointerDown={e=>{drag.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}}
      onLostPointerCapture={()=>drag.current=null}
      onPointerMove={e=>{
        if(drag.current===null)return;
        const delta=e.clientX-drag.current;
        drag.current=e.clientX;
        turn(v=>v+delta*.018);
      }}>
      <Canvas orthographic dpr={reveal?1:[1,1.5]} frameloop={reduced?'demand':'always'}>
        <hemisphereLight args={['#fff7fe','#fbd7cc',1.74]}/>
        <directionalLight position={[-4,6,5]} color="#fff2d9" intensity={2.04}/>
        <directionalLight position={[2,3,-4]} color="#d8cbff" intensity={1.55}/>
        {reveal&&!reduced&&<Petals id={id} legendary={reveal==='legendary'}/>}
        <Specimen reveal={reveal} id={id} angle={angle} reduced={reduced}/>
      </Canvas>
    </div>
    {!reveal&&<div className="flex items-center justify-center gap-4 text-sm pb-3">
      <button className="rounded-full px-4 min-h-11 bg-white/15" onClick={()=>turn(v=>v-Math.PI/4)}>หมุนซ้าย</button>
      <span>ลากเพื่อหมุน</span>
      <button className="rounded-full px-4 min-h-11 bg-white/15" onClick={()=>turn(v=>v+Math.PI/4)}>หมุนขวา</button>
    </div>}
  </>;
}
