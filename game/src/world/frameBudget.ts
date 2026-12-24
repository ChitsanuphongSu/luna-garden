// Reserve a little GPU headroom for touch controls in either tablet orientation.
export function villageScale(width:number,height:number,touch:boolean){
  if(!touch||Math.min(width,height)<600)return 1;
  return Math.max(.75,Math.min(.9,Math.sqrt(960000/(width*height))));
}

// Automatic quality only. Two slow windows filter out isolated stalls.
// Require a stationary camera before changing the drawing buffer.
export function frameBudget(ceiling=1){
  let warmup=.8,seconds=0,frames=0,fast=0,slow=0,scale=ceiling,pending=ceiling,still=0;
  const floor=Math.max(.7,ceiling*.85);
  return (dt:number,moving=false)=>{
    if(dt<=0||dt>.25){
      pending=scale;
      warmup=.8;
      seconds=frames=fast=slow=still=0;
      return;
    }
    still=moving?0:still+dt;
    if(warmup>0){warmup-=dt;return}
    seconds+=dt;
    frames++;
    if(seconds>=1){
      const fps=frames/seconds;
      seconds=frames=0;
      fast=fps>=50?fast+1:0;
      slow=fps<30?slow+1:0;
      pending=slow>=2 ? floor : fast>=4 ? ceiling : scale;
    }
    if(still<.5||pending===scale)return;
    fast=slow=seconds=frames=0;
    warmup=.8;
    return scale=pending;
  };
}
