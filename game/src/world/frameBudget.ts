// Limit automatic plaza fill rate on desktop and reserve headroom for tablet controls.
export function villageScale(width:number,height:number,touch:boolean){
  if(Math.min(width,height)<600)return 1;
  if(!touch)return Math.max(.85,Math.min(1,Math.sqrt(850000/(width*height))));
  return Math.max(.75,Math.min(.9,Math.sqrt(960000/(width*height))));
}

// Automatic quality only. Two slow windows filter out isolated stalls.
// Require a stationary camera before changing the drawing buffer.
export function frameBudget(ceiling=1){
  let warmup=.8,seconds=0,frames=0,lastLate=0,late=0,fast=0,slow=0,scale=ceiling,pending=ceiling,still=0;
  const floor=Math.max(.7,ceiling*.85);
  return (dt:number,moving=false)=>{
    if(dt<=0||dt>.25){
      pending=scale;
      warmup=.8;
      seconds=frames=lastLate=late=fast=slow=still=0;
      return;
    }
    still=moving?0:still+dt;
    if(warmup>0){warmup-=dt;return}
    seconds+=dt;
    frames++;
    if(dt>.025){late++;lastLate=seconds}
    if(seconds>=1){
      const fps=frames/seconds;
      // An average near 55 fps can still hide a missed refresh every tenth frame.
      const uneven=late>frames*.05 && lastLate>.5;
      fast=fps>=50&&!uneven?fast+1:0;
      slow=fps<30||uneven?slow+1:0;
      seconds=frames=lastLate=late=0;
      pending=slow>=2 ? floor : fast>=4 ? ceiling : scale;
    }
    if(still<.5||pending===scale)return;
    fast=slow=seconds=frames=lastLate=late=0;
    warmup=.8;
    return scale=pending;
  };
}
