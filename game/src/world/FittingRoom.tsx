import {useReducedMotion} from '../game/preferences';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {pose,type Cue} from './fittingMotion';
import {useRef,useMemo,useLayoutEffect,useEffect} from 'react';
import {dressedFarmer,release} from './models';
import type {Avatar} from '../game/avatar';

type Props={avatar:Avatar; angle:number; close:boolean; cue:Cue|null};
function Model({avatar,angle,close,cue}:Props){
  const player=useMemo(()=>{
    const model=dressedFarmer(avatar,true);
    model.tools.can.visible=false;
    model.grip.position.set(0,.615,.084);
    model.followHands();
    // The garden camera looks down. Level the gaze for the dressing mirror.
    const head=model.parts.head;
    head.rotation.x=0;
    head.position.set(0,-1.33,0);
    model.base.traverse(node=>node.layers.set(0));
    return model;
  },[avatar]);
  useEffect(()=>()=>release(player.base),[player]);
  const {size,camera}=useThree();
  useLayoutEffect(()=>{
    // Frame a bust on tall desktop stages and leave room for the hat on phones.
    camera.zoom=close
      ?Math.min(size.width/(size.width<size.height?2.14:2.84),size.height/2.25)
      :Math.min(size.width/3.56,size.height/4.08);
    camera.position.set(0,close?2.42:2.94,10);
    camera.lookAt(0,close?2.035:1.52,0);
    camera.updateProjectionMatrix();
  },[camera,size,close]);
  const reduced=useReducedMotion();
  const started=useRef<number|null>(null);
  useLayoutEffect(()=>{started.current=null},[cue]);
  useFrame(({clock})=>{
    const still=reduced;
    player.update(still?1:clock.elapsedTime);
    const now=clock.elapsedTime;
    if(started.current===null)started.current=now;
    const motion=cue&&!still?pose(cue.gesture,now-started.current):null;
    player.base.rotation.y=angle+(motion?.yaw??0);
    player.base.position.y=motion?.rise??0;
    player.legs[1].rotation.x=-(motion?.foot??0);
    player.followHands(motion?.arm??0);
    if(motion){
      player.neck.rotation.z+=motion.tilt;
      player.neck.rotation.x+=motion.nod;
      player.hairTips.rotation.z-=motion.tilt*.53;
      player.emote(0,motion.smile);
    }
  });
  return <>
    <hemisphereLight args={['#fff8eb','#ffe8d6',2.09]}/>
    <directionalLight position={[-3,6,5]} intensity={1.85}/>
    <directionalLight position={[3,4,-3]} intensity={2.1} color="#fff2c3"/>
    <primitive object={player.base}/>
    <mesh position-y={-.19}><cylinderGeometry args={[1.38,1.06,.37,16]}/><meshStandardMaterial color="#ac744c" flatShading/></mesh>
    <mesh position-y={-.048}><cylinderGeometry args={[1.43,1.39,.16,16]}/><meshStandardMaterial color="#95be46" flatShading/></mesh>
    {[-1,1].map(i=><group key={i} position={[i*1.04,.085,.33*i]}>
      {[0,1,2,3,4].map(n=><mesh key={n} position={[Math.sin(n*1.257)*.105,0,Math.cos(n*1.257)*.1]}>
        <icosahedronGeometry args={[.081,0]}/><meshStandardMaterial color="#fff8da"/></mesh>)}
      <mesh position-y={.054}><icosahedronGeometry args={[.086,1]}/><meshStandardMaterial color="#ffac32"/></mesh>
    </group>)}
  </>;
}
export default function FittingRoom(props:Props & {fail:()=>void}){
  return <Canvas orthographic dpr={[1,1.6]} gl={{antialias:true,alpha:true}}
    onCreated={({gl})=>gl.domElement.addEventListener('webglcontextlost',props.fail,{once:true})}>
    <Model {...props}/>
  </Canvas>;
}
