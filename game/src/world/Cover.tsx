import {useReducedMotion} from '../game/preferences';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {useEffect,useMemo,useLayoutEffect} from 'react';
import * as T from 'three';
import {Batch,bloom,building,bunny,dressedFarmer,grass,pickedCrop,release} from './models';
import {starter,type Avatar} from '../game/avatar';

function garden(avatar:Avatar){
  const root=new T.Group(),b=new Batch(),farmer=dressedFarmer(avatar,true),mochi=bunny(true);
  farmer.tools.can.visible=false;
  farmer.grip.position.set(0,.615,.084);
  farmer.followHands();
  farmer.head.rotation.x=-.16;
  farmer.head.position.set(0,-1.306,.29);
  farmer.base.position.x=-.52;
  farmer.base.rotation.y=.19;
  mochi.base.position.set(1.01,0,.37);
  mochi.base.rotation.y=-.29;
  mochi.base.scale.setScalar(1.12);
  const home=building(true,false);
  home.position.set(2.18,0,-5.2);
  home.rotation.y=-.29;
  root.add(home,farmer.base,mochi.base);
  b.add('block','#b3ce61',0,-.16,0,50,.32,60,0,0,0,grass);
  b.shade(-.53,0,2.62,1.6);
  b.shade(1,.4,1.84,1.06);
  for(let j=-5;j<=5;j++){
    b.add('tuft',j%2?'#79be9a':'#9bcfa2',j*3,0,-10,6,4+2*Math.cos(j*3),4);
    for(const z of [-2.1,2.7]){
      if(z>0&&Math.abs(j)<4)continue;
      b.add('soft','#c9874f',j*.63,.46,z,.18,1,.19);
      b.add('soft','#ffd88d',j*.63,.94,z,.23,.13,.23);
      b.add('soft','#dda56b',j*.63,.62,z-.11,.68,.16,.12);
    }
  }
  for(const side of [-1,1]){
    const x=side*3.62;
    b.add('tube','#945240',x,1.62,-1,.54,3.57,.6,side*.12);
    for(let i=0;i<18;i++){
      const a=i*2.4;
      b.add('crown',i%3===0?'#ffa1ad':i%2?'#ffbfd2':'#ffdee0',
        x+1.36*Math.sin(a),3.69+.8*Math.sin(i*4),-1+Math.cos(a),1.82,1.38,1.54,a,.12,a);
    }
  }
  for(let j=0;j<95;j++){
    const x=Math.sin(j*7.1)*6,z=Math.cos(j*13)*3;
    if(Math.abs(x)<2.12&&z> -1.62)continue;
    const r=.34+.14*Math.sin(j*1.7);
    b.add('tuft',j%2?'#83b548':'#6ba947',x,r*.55,z,r*2,r*1.76,r*2);
    bloom(b,x,r*1.3,z+.27,['#ff6573','#ffdb59','#fff5db','#f8a5d9'][j%4],.15);
  }
  for(let j=-6;j<=6;j++){
    const crop=pickedCrop(['pumpkin','carrot','strawberry','cabbage'][(j+6)%4]);
    crop.position.set(j*.68,-.22,1.97+.18*Math.cos(j*2));
    crop.scale.setScalar(.74);
    root.add(crop);
    bloom(b,j*.68+.32,.36,2.13,j%2?'#fff4ba':'#ff92ad',.14);
  }
  root.add(b.build());
  root.traverse(node=>node.layers.set(0));
  return {root,farmer,mochi};
}
function Scene({avatar}:{avatar:Avatar}){
  const {root,farmer,mochi}=useMemo(()=>garden(avatar),[avatar]);
  useEffect(()=>()=>release(root),[root]);
  const {size,camera}=useThree();
  useLayoutEffect(()=>{
    const narrow=size.width<640||size.height>size.width*1.14;
    const x=narrow?0:Math.min(2.35,246/Math.max(1,size.width/9));
    camera.zoom=Math.min(size.width/(narrow?5.35:9.4),size.height/(narrow?10.6:5.5));
    const y=narrow?1.55-size.height*.23/camera.zoom:1.67;
    camera.position.set(x,y+8.2,28);
    camera.lookAt(x,y,0);
    camera.updateProjectionMatrix();
  },[camera,size]);
  useFrame(({clock})=>{
    farmer.update(clock.elapsedTime);
    mochi.update(clock.elapsedTime);
  });
  return <primitive object={root}/>;
}
export default function Cover({avatar=starter}:{avatar?:Avatar}){
  return <Canvas orthographic dpr={[1,1.5]} frameloop={useReducedMotion()?'demand':'always'}
    fallback={<p>ต้องใช้ WebGL 2 เพื่อเปิดสวน</p>}>
    <color attach="background" args={['#a7e1ef']}/>
    <fog attach="fog" args={['#fff1cf',30.6,43.6]}/>
    <hemisphereLight args={['#fffaff','#ffe3cc',1.77]}/>
    <directionalLight position={[-4,7,4]} color="#fff2da" intensity={2.1}/>
    <Scene avatar={avatar}/>
  </Canvas>;
}
