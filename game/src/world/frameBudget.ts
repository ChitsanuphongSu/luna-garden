// Only automatic quality uses this controller. Keep UI at native resolution.
// Wait out scene setup, then require a sustained slowdown or a longer
// period of spare capacity before reallocating the WebGL drawing buffer.
export function frameBudget(initialScale=1){
  let warmup=.8,seconds=0,frames=0,fast=0,scale=initialScale,pending=initialScale;
  return (dt:number,moving=false)=>{
    if(dt<=0||dt>.25){
      pending=scale;
      warmup=.8;
      seconds=frames=fast=0;
      return;
    }
    if(warmup>0){warmup-=dt;return}
    seconds+=dt;
    frames++;
    if(seconds>=1){
      const fps=frames/seconds;
      frames=seconds=0;
      fast=fps>=50?fast+1:0;
      pending=fps<27 ? .85 : fast>=4 ? 1 : scale;
    }
    // Never reallocate the drawing buffer mid-step, including tap-to-walk.
    if(moving||pending===scale)return;
    fast=0;
    warmup=.35;
    return scale=pending;
  };
}
