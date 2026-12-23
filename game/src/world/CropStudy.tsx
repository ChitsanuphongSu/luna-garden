import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {cropModel,release} from './models';

function Specimen({id,angle,reduced}:{id:string;angle:number;reduced:boolean}){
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
  useFrame(({clock:timer})=>{if(clock)clock.value=timer.elapsedTime});
  return <primitive object={plant} rotation-y={angle}/>;
}

export default function CropStudy({id}:{id:string}){
  const [angle,turn]=useState(-.24);
  const drag=useRef<number|null>(null);
  const reduced=useMemo(()=>matchMedia('(prefers-reduced-motion: reduce)').matches,[]);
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
      <Canvas orthographic dpr={[1,1.5]} frameloop={reduced?'demand':'always'}>
        <hemisphereLight args={['#fff7fe','#fbd7cc',1.74]}/>
        <directionalLight position={[-4,6,5]} color="#fff2d9" intensity={2.04}/>
        <directionalLight position={[2,3,-4]} color="#d8cbff" intensity={1.55}/>
        <Specimen id={id} angle={angle} reduced={reduced}/>
      </Canvas>
    </div>
    <div className="flex items-center justify-center gap-4 text-sm pb-3">
      <button className="rounded-full px-4 min-h-11 bg-white/15" onClick={()=>turn(v=>v-Math.PI/4)}>หมุนซ้าย</button>
      <span>ลากเพื่อหมุน</span>
      <button className="rounded-full px-4 min-h-11 bg-white/15" onClick={()=>turn(v=>v+Math.PI/4)}>หมุนขวา</button>
    </div>
  </>;
}
