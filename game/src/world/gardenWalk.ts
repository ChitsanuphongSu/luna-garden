import {soundFX} from '../game/sound';
import * as T from 'three';
import type { PlotTile } from '../game/types';
import type { farmer, bunny } from './models';

type Point={x:number,z:number};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const workingYaw=.57;
const turn=(from:number,to:number,dt:number)=>{
  const angle=Math.atan2(Math.sin(to-from),Math.cos(to-from));
  return from+angle*(1-Math.exp(-16*dt));
};

// Positions in plot units keep the same route through orientation changes.
// Work from the near-left seam so the player never stands on the crop.
export function gardenWalk(player:ReturnType<typeof farmer>,mochi:ReturnType<typeof bunny>){
  const home={x:-1.48,z:1.91};
  const pos={...home};
  const path:Point[]=[];
  let manual=false;
  let goal:number|null=null;
  let atHome=true, waiting=0, step=0, stride=0, petStep=0;
  let blend=0, heading=.38, petHeading=.35;
  const pet={x:-2.18,z:2.52};
  const petTarget={...pet};
  const trail:Point[]=[];
  function remember(){
    const last=trail.at(-1);
    if(!last || distance(last,pos)>.08)trail.push({...pos});
    // Keep the most recent turn for a short following distance.
    let length=0;
    for(let i=trail.length-1;i>0;i--){
      length+=distance(trail[i],trail[i-1]);
      if(length>=.56){trail.splice(0,i-1);break;}
    }
  }
  function route(dest:Point){
    path.length=0;
    const viaX=pos.x<-.5?pos.x:Math.round(pos.x+.5)-.5;
    const add=(x:number,z:number)=>{
      if(distance(path.at(-1)??pos,{x,z})>.0001)path.push({x,z});
    };
    add(viaX,pos.z);
    add(viaX,dest.z);
    add(dest.x,dest.z);
  }
  function go(tile:PlotTile){
    manual=false;
    goal=tile.index;
    atHome=false;
    waiting=0;
    remember();
    route({x:tile.col===0?-.77:tile.col-.5,z:tile.row+.5});
  }
  function cancel(){
    goal=null;
    waiting=0;
    if(!atHome){
      // Leave along the current seam before heading back up the side path.
      const lane=path[0] && Math.abs(path[0].x-pos.x)<.001?path[0].z:pos.z;
      path.length=0;
      if(lane!==pos.z)path.push({x:pos.x,z:lane});
      path.push({x:home.x,z:lane},home);
      atHome=true;
    }
  }
  function frame(delta:number,mobile:boolean,input?:Point,plots:PlotTile[]=[],reduced=false){
    const dt=Math.min(delta,.06);
    let moved=0;
    if(input && (input.x || input.z)){
      manual=true;
      atHome=false;
      waiting=0;
      goal=null;
      path.length=0;
      const speed=dt*2.25/Math.max(1,Math.hypot(input.x,input.z));
      const oldX=pos.x,oldZ=pos.z;
      // The side fences end at the edges of the three beds. Leave the
      // approach to the cottage clear, and slide along blocked axes.
      const clear=(x:number,z:number)=>!(z<.39 && (x<-.62 || x>2.55)) &&
        !(z<-.42 && x>.05) && !plots.some(p=>p.zone===1 && p.cropId &&
        (x-p.col)**2+(z-p.row)**2<.36**2);
      const x=T.MathUtils.clamp(oldX+input.x*speed,mobile?-1.54:-1.76,mobile?2.76:3.06);
      const z=T.MathUtils.clamp(oldZ+input.z*speed,-.58,3.04);
      if(clear(x,oldZ))pos.x=x;
      if(clear(pos.x,z))pos.z=z;
      moved=Math.hypot(pos.x-oldX,pos.z-oldZ);
      heading=turn(heading,Math.atan2(input.x,input.z),dt);
    }
    if(waiting>0 && (waiting-=dt)<=0)cancel();
    let remaining=dt*3.45;
    while(path.length && remaining>0){
      const next=path[0], d=distance(pos,next);
      if(d<.0001){path.shift();continue;}
      const amount=Math.min(d,remaining);
      const dx=(next.x-pos.x)/d,dz=(next.z-pos.z)/d;
      heading=turn(heading,Math.atan2(dx,dz),dt);
      pos.x+=dx*amount;
      pos.z+=dz*amount;
      moved+=amount;
      remaining-=amount;
      if(d<=amount)path.shift();
    }
    const walking=path.length>0 || (manual && moved>0);
    const rest=atHome && !walking;
    if(!walking && !manual)heading=turn(heading,atHome?.38:workingYaw,dt);
    const approach=(value:number,target:number,speed:number)=>T.MathUtils.damp(value,target,speed,dt);
    blend=approach(blend,rest?0:1,6);
    stride=reduced?0:approach(stride,walking?1:0,18);
    const foot=Math.floor(step/Math.PI);
    step+=moved*6.1;
    if(foot!==Math.floor(step/Math.PI))soundFX.step(pos.x>-.8);
    const d=mobile?1.26:1.81;
    const ox=(mobile?.6:.643)-d,oz=2.73-d;
    const elevation=(x:number,z:number)=>.26*T.MathUtils.smoothstep(x,-.79,-.39)
      *(1-T.MathUtils.smoothstep(z,2.42,2.65))
      *(1-T.MathUtils.smoothstep(x,2.43,2.7));
    const size=mobile?.855:1.216;
    const scale=size*(1-.264*blend);
    const base=player.base;
    base.scale.setScalar(scale);
    base.position.set(ox+pos.x*d,elevation(pos.x,pos.z),oz+pos.z*d);
    // Match the original opening composition on portrait screens.
    if(mobile)base.position.addScaledVector(homeShift,1-blend);
    base.rotation.y=heading;
    player.legs.forEach((leg,i)=>{
      const phase=step+i*Math.PI;
      leg.rotation.x=.61*Math.sin(phase)*stride;
      leg.position.y=.53+.123*Math.max(0,Math.cos(phase))*stride;
    });
    player.torso.position.y=.5+.052*stride*Math.abs(Math.cos(step));
    player.torso.rotation.z+=.048*stride*Math.sin(step);
    player.neck.rotation.x+=.065*stride;
    player.hairTips.rotation.z+=.064*stride*Math.sin(step-.46);
    player.hairTips.rotation.x+=.048*stride*Math.cos(2*step-.63);

    // Follow the same bends a short distance behind. Keep to the side
    // when turning back so the two silhouettes don't pass through each other.
    if(walking){
      remember();
      petTarget.x=trail[0].x-.09;
      petTarget.z=trail[0].z+.17;
    }else{
      trail.length=0;
      petTarget.x=rest?-2.18:pos.x-.84;
      petTarget.z=rest?2.52:pos.z+.13;
    }
    const gap=distance(pet,petTarget);
    const amount=Math.min(dt*3.95,gap*(1-Math.exp(-8*dt)));
    if(gap>.0001){
      pet.x+=(petTarget.x-pet.x)*amount/gap;
      pet.z+=(petTarget.z-pet.z)*amount/gap;
    }
    if(pet.z<.39 && (pet.x<-.62 || pet.x>2.55))pet.z=.39;
    const separation=distance(pet,pos);
    if(separation<.68){
      const away=Math.atan2(pet.x-pos.x,pet.z-pos.z);
      pet.x=pos.x+.68*Math.sin(away);
      pet.z=pos.z+.68*Math.cos(away);
    }
    pet.x=Math.max(pet.x,mobile?-2.18:-2.43);
    const previousHop=Math.floor(petStep/Math.PI);
    petStep+=amount*7.1;
    if(amount>.02 && previousHop!==Math.floor(petStep/Math.PI))soundFX.hop();
    const follow=reduced?0:T.MathUtils.smoothstep(gap,.02,.42);
    const look=gap>.26?Math.atan2(pos.x-pet.x,pos.z-pet.z):rest?.35:.53;
    petHeading=turn(petHeading,look,dt);
    mochi.base.rotation.y=petHeading;
    mochi.base.scale.setScalar((mobile?1.05:1.246)*(1-.31*blend));
    mochi.base.position.set(ox+pet.x*d,elevation(pet.x,pet.z),oz+pet.z*d);
    if(mobile)mochi.base.position.addScaledVector(petShift,1-blend);
    mochi.hop.position.y=.175*follow*Math.abs(Math.sin(petStep));
    mochi.hop.rotation.x=.14*follow*Math.cos(petStep);
    if(!walking && goal!==null && Math.cos(heading-workingYaw)>.988){
      const index=goal;
      goal=null;
      waiting=2.35;
      return index;
    }
    return null;
  }
  const homeShift=new T.Vector3(-2.26-(-.66+home.x*1.26),0,4.375-(1.47+home.z*1.26));
  const petShift=new T.Vector3(-2.92-(-.66-2.18*1.26),0,5.49-(1.47+2.52*1.26));
  return {go,cancel,frame};
}
