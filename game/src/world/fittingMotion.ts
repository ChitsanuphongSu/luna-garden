export type Gesture='spin'|'nod'|'step'|'smile'|'wave';
export const duration={spin:.93,nod:.56,step:.56,smile:.43,wave:.82};
export type Cue={gesture:Gesture};
const ease=(x:number)=>x*x*(3-2*x);
const pulse=(x:number)=>Math.sin(Math.PI*x)**2;

// Times are independent of frame rate. Every gesture ends on the player's chosen heading.
export function pose(gesture:Gesture,time:number){
  const t=Math.min(1,Math.max(0,time/duration[gesture]));
  const weight=t>=1?0:pulse(t);
  const spin=gesture==='spin',wave=gesture==='wave',step=gesture==='step';
  const jump=wave||step?Math.max(0,1-((t-.44)/.31)**2):0;
  return {
    yaw:spin&&t<1?ease(t)*2*Math.PI:0,
    tilt:(gesture==='nod'?.23:spin?-.11:.082)*weight,
    nod:gesture==='nod'&&weight?.16*Math.sin(2*Math.PI*t)*weight:0,
    rise:(wave?.185:.121)*jump,
    foot:step?.47*weight:0,
    smile:(spin||wave?1:.59)*weight,
    arm:wave?weight*(1.67+.32*Math.sin(t*Math.PI*6)):spin?.64*weight:0
  };
}
