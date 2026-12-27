import {useMemo,useRef} from 'react';
import * as T from 'three';
import {dist,type Point} from '../game/village';
import type {Direction} from './direction';

export function Ground({input,paused}:{input:Direction;paused:boolean}){
  const press=useRef<{id:number;x:number;y:number;generation:number}|null>(null);
  const busy=()=>paused||input.pointer!==null||input.keys.size>0;
  return <>
    <div aria-hidden data-ground="" className="absolute inset-0 touch-none select-none"
      onPointerDown={e=>{
        press.current=null;
        if(busy()||!e.isPrimary||e.button!==0)return;
        e.currentTarget.setPointerCapture(e.pointerId);
        press.current={id:e.pointerId,x:e.clientX,y:e.clientY,generation:input.generation};
      }}
      onPointerMove={e=>{
        const p=press.current;
        if(p&&p.id===e.pointerId&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>9)press.current=null;
      }}
      onPointerCancel={()=>press.current=null}
      onLostPointerCapture={()=>press.current=null}
      onPointerUp={e=>{
        const p=press.current;
        press.current=null;
        if(!p||p.id!==e.pointerId||p.generation!==input.generation||busy()||
          Math.hypot(e.clientX-p.x,e.clientY-p.y)>9)return;
        const r=e.currentTarget.getBoundingClientRect();
        input.tap={x:2*(p.x-r.left)/r.width-1,y:1-2*(p.y-r.top)/r.height};
      }}/>
    <span hidden aria-hidden ref={el=>{input.label=el}} className="walk-distance pointer-events-none absolute left-0 top-0 z-10 will-change-transform rounded-full border border-amber-200 bg-amber-950/90 px-2 py-0.5 text-sm font-bold whitespace-nowrap text-amber-50 shadow-md"/>
  </>;
}

export function remainingDistance(pos:Point,path:Point[]){
  let d=0;
  for(const p of path){d+=dist(pos,p);pos=p}
  return d;
}

const ignore=()=>{};
export function useWalkGuide(input:Direction){
  const dots=useRef<T.InstancedMesh>(null),ring=useRef<T.Mesh>(null);
  const guide=useMemo(()=>{
    const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0);
    const point=new T.Vector3(),mouse=new T.Vector2(),dash=new T.Object3D();
    let generation=-1;
    const head=new T.Vector3();
    function read(camera:T.Camera,y:number,player:T.Object3D){
      const tap=input.tap;
      input.tap=undefined;
      if(!tap)return;
      ray.setFromCamera(mouse.set(tap.x,tap.y),camera);
      head.copy(player.position);
      head.y+=1.85*player.scale.y;
      if(ray.ray.distanceSqToSegment(player.position,head)<(.42*player.scale.x)**2)return;
      plane.constant=-y;
      if(ray.ray.intersectPlane(plane,point)){
        generation=input.generation;
        return {x:point.x,z:point.z};
      }
    }
    function draw(camera:T.Camera,size:{width:number;height:number},pos:Point,path:Point[],
      time:number,height:(x:number,z:number)=>number,unit=1,ox=0,oz=0){
      const mesh=dots.current,goal=ring.current,label=input.label;
      if(!mesh||!goal||!label)return;
      const end=path.at(-1);
      if(!end||generation!==input.generation){
        mesh.visible=goal.visible=false;
        if(!label.hidden)label.hidden=true;
        generation=-1;
        return;
      }
      mesh.visible=goal.visible=true;
      // Anchor spacing at the destination so dashes disappear under the feet.
      let count=0,offset=.32;
      for(let i=path.length-1;i>=0;i--){
        const a=path[i],b=path[i-1]??pos,length=dist(a,b)*unit;
        const yaw=Math.atan2(b.x-a.x,b.z-a.z);
        while(offset<length&&count<mesh.instanceMatrix.count){
          const x=a.x+(b.x-a.x)*offset/length,z=a.z+(b.z-a.z)*offset/length;
          dash.position.set(ox+x*unit,height(x,z)+.075,oz+z*unit);
          dash.rotation.y=yaw;
          dash.updateMatrix();
          mesh.setMatrixAt(count++,dash.matrix);
          offset+=.36;
        }
        offset-=length;
      }
      mesh.count=count;
      if(count){
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0,count*16);
        mesh.instanceMatrix.needsUpdate=true;
      }
      goal.position.set(ox+end.x*unit,height(end.x,end.z)+.08,oz+end.z*unit);
      goal.scale.setScalar(1+.09*Math.sin(time*4));
      point.copy(goal.position).project(camera);
      const x=T.MathUtils.clamp(Math.round((1+point.x)*size.width/2),38,size.width-38);
      const y=T.MathUtils.clamp(Math.round((1-point.y)*size.height/2)-24,34,size.height-4);
      label.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)';
      const text=Math.max(.1,remainingDistance(pos,path)).toFixed(1)+' ม.';
      if(label.textContent!==text)label.textContent=text;
      if(label.hidden)label.hidden=false;
    }
    return {read,draw,get cancelled(){return generation>=0&&generation!==input.generation}};
  },[input]);
  const visual=<>
    <instancedMesh ref={dots} args={[undefined,undefined,256]} frustumCulled={false} raycast={ignore}>
      <boxGeometry args={[.067,.018,.21]}/><meshBasicMaterial color="#fff1ad" toneMapped={false}/>
    </instancedMesh>
    <mesh ref={ring} rotation-x={-Math.PI/2} raycast={ignore}>
      <ringGeometry args={[.19,.28,40]}/><meshBasicMaterial color="#ffda78" transparent opacity={.91} toneMapped={false}/>
    </mesh>
  </>;
  return {guide,visual};
}
