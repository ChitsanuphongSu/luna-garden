import type {PlotTile} from '../game/types';
import {clearStep,route} from '../game/village';

export type Point={x:number;z:number};
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
const radius=.21;
// Coordinates are relative to the top-left bed. The north path runs
// between the back of the beds and the cottage, stream and greenhouse.
export const walls=[
  {left:-3,right:-.48,top:-3,bottom:-.78},
  {left:-.48,right:.68,top:-3,bottom:-.84},
  {left:.68,right:4,top:-3,bottom:-1.4},
  {left:-3,right:-1.81,top:-.26,bottom:.36},
  {left:2.97,right:4,top:-.26,bottom:.36},
  {left:1.37,right:4,top:3.15,bottom:5},
];
export function clearLine(a:Point,b:Point){
  return !walls.some(w=>{
    let start=0,end=1;
    for(const [origin,delta,lo,hi] of [[a.x,b.x-a.x,w.left,w.right],[a.z,b.z-a.z,w.top,w.bottom]]){
      if(!delta){if(origin<lo||origin>hi)return false;continue}
      const u=(lo-origin)/delta,v=(hi-origin)/delta;
      start=Math.max(start,Math.min(u,v));
      end=Math.min(end,Math.max(u,v));
    }
    return start<=end;
  });
}
const activeWall=(w:typeof walls[number],zones:number)=>zones===1||!(w.left===2.97||w.top===3.15);
const right=(zones:number)=>zones===4?5.81:zones>1?4.82:3.06;
const bottom=(zones:number)=>zones>=3?3.82:3.04;
export function gardenRoute(from:Point,to:Point,plots:PlotTile[],zones:number,decor:typeof walls=[]):Point[]{
  const solids=walls.filter(w=>activeWall(w,zones));
  const crops=plots.filter(p=>p.zone<=zones&&p.cropId);
  const open=({x,z}:Point)=>x>=-1.76&&x<=right(zones)&&z>=-.63&&z<=bottom(zones)
    &&!solids.some(w=>(x-clamp(x,w.left,w.right))**2+(z-clamp(z,w.top,w.bottom))**2<radius**2)
    &&!decor.some(w=>x>=w.left&&x<=w.right&&z>=w.top&&z<=w.bottom)
    &&!crops.some(p=>(x-p.col)**2+(z-p.row)**2<.36**2);
  const dest={x:clamp(to.x,-1.76,right(zones)),z:clamp(to.z,-.63,bottom(zones))};
  // An action can plant a crop under the player. Leave it by the shortest
  // open exit before applying normal clearance to the rest of the path.
  if(!open(from)){
    for(let r=1;r<=15;r++){
      let exit:Point|undefined;
      for(let i=0;i<32;i++){
        const a=i*Math.PI/16;
        const q={x:from.x+r*.05*Math.cos(a),z:from.z+r*.05*Math.sin(a)};
        if(open(q)&&(!exit||distance(q,dest)<distance(exit,dest)))exit=q;
      }
      if(exit)return [exit,...gardenRoute(exit,dest,plots,zones,decor)];
    }
    return [];
  }
  if(clearStep(from,dest,open))return [dest];
  const path=route(from,dest,false,true,{scale:10,open});
  // Skip grid turns wherever the gardener has a clear straight approach.
  const smooth:Point[]=[];
  for(let i=0;i<path.length;){
    let j=path.length-1;
    while(j>i&&!clearStep(smooth.at(-1)??from,path[j],open))j--;
    smooth.push(path[j]);i=j+1;
  }
  return smooth;
}
export function slide(pos:Point,vector:Point,seconds:number,plots:PlotTile[],zones=1){
  const length=Math.hypot(vector.x,vector.z);
  const amount=Math.min(seconds,.06)*2.25/Math.max(1,length);
  function push(x:number,z:number,r:number){
    const dx=pos.x-x,dz=pos.z-z,d=Math.hypot(dx,dz);
    if(d>=r)return;
    if(!d){pos.x=x-r;return}
    pos.x=x+r*dx/d;
    pos.z=z+r*dz/d;
  }
  // Small steps keep the centre outside each solid even on a slow frame.
  const steps=Math.max(1,Math.ceil(amount*length/.06));
  for(let i=0;i<steps;i++){
    // A seed can be planted under the gardener via the action key.
    // Allow steps out of the new crop, but never deeper into it.
    const open=(x:number,z:number)=>!plots.some(p=>{
      if(p.zone>zones || !p.cropId)return false;
      const next=(x-p.col)**2+(z-p.row)**2;
      return next<.36**2 && next<=(pos.x-p.col)**2+(pos.z-p.row)**2;
    });
    const x=pos.x+vector.x*amount/steps,z=pos.z+vector.z*amount/steps;
    if(open(x,pos.z))pos.x=x;
    if(open(pos.x,z))pos.z=z;
    for(const w of walls)if(activeWall(w,zones))push(clamp(pos.x,w.left,w.right),clamp(pos.z,w.top,w.bottom),radius);

    pos.x=clamp(pos.x,-1.76,right(zones));
    pos.z=clamp(pos.z,-.63,bottom(zones));
  }
}
