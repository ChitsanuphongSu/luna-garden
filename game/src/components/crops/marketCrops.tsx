import {botanicalParts} from '../../game/botany';
import {newModels} from '../../game/collection';
import {CROP_MAP} from '../../game/data';
import {type ArtProps,type CropArtSet,SILHOUETTE_FILL,CROP_STROKE} from './shared';

function art(id:string,stage:number){
  const parts=botanicalParts(CROP_MAP[id],stage);
  return function MarketCrop({size=48,silhouette,label,className}:ArtProps){
    return <svg width={size} height={size} viewBox="-52 0 104 104" role="img" aria-label={label} className={className}>
      <g stroke={silhouette?SILHOUETTE_FILL:CROP_STROKE} strokeWidth={1.5}
        transform={stage===2?'translate(0 31) scale(.69)':stage===1?'translate(0 -25)':stage===0?'translate(0 -28)':'translate(0 0)'}>
        {parts.map(({x,y,w,h,color,angle},i)=><ellipse key={i} rx={w/2} ry={h/2}
          transform={`translate(${x} ${101-y}) rotate(${-angle*180/Math.PI})`} fill={silhouette?SILHOUETTE_FILL:color}/>)}
      </g>
    </svg>
  }
}
export const marketArt:Record<string,CropArtSet>=Object.fromEntries([...newModels].map(id=>[id,{
  Seed:art(id,0),Sprout:art(id,1),Growing:art(id,2),Mature:art(id,3)
}]));
