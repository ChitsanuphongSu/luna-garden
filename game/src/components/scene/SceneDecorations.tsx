import type {GameState} from '../../game/types';
import {DecorSprite} from '../StorybookArt';

export function SceneDecorations({state,isNightOrEvening}:{state:GameState;isNightOrEvening:boolean}){
 return <div className="absolute inset-0 pointer-events-none">
   {state.placements.map(p=>{
     const x=p.gridX+(p.footprint[0]-1)/2,z=p.gridZ+(p.footprint[1]-1)/2;
     return <div key={p.instanceId} data-decor={p.decorId} className="absolute" style={{
       left:(x<2?6+9*x:x>7?85+(x-8)*9:22+(x-2)*11.2)+'%',
       top:(z<6?32+(z-2)*10:72+(z-6)*8)+'%',
       transform:'translate(-50%,-50%) scaleX('+(p.rotation>=180?-1:1)+') skewY('+(p.rotation%180?9:0)+'deg)',width:'clamp(40px,7vw,84px)'
     }}><div className="[&>svg]:w-full [&>svg]:h-auto"><DecorSprite decorId={p.decorId} size={68} isNight={isNightOrEvening}/></div></div>
   })}
 </div>
}
