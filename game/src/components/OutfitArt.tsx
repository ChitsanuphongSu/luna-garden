import {ModelView} from './ModelView';
import type {Avatar,Part} from '../game/avatar';
export function OutfitArt({avatar,part,index}:{avatar:Avatar;part:Part;index:number}){
  return <ModelView kind="outfit" className="outfit-art" part={part}
    avatar={{...avatar,partIds:{...avatar.partIds,[part]:index}}}/>;
}
