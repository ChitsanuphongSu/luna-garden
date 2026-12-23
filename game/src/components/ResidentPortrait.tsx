import {Scissors,Hexagon,Flower2,Soup,Sprout,Fish,Wheat,Moon} from 'lucide-react';
import {residents} from '../game/residents';
import {AvatarPortrait} from './Wardrobe';

const badges={scissors:Scissors,honey:Hexagon,flower:Flower2,soup:Soup,sprout:Sprout,fish:Fish,wheat:Wheat,moon:Moon};
export function ResidentPortrait({id}:{id:keyof typeof residents}){
  const [name,job,badge,avatar]=residents[id];
  const Badge=badges[badge];
  return <div role="img" aria-label={name+' '+job} className="relative h-16 w-16 sm:h-20 sm:w-20 rounded-2xl border-2 border-[#d7c1a3] bg-[#fff3cf] shrink-0">
    <AvatarPortrait avatar={avatar}/>
    <Badge size={19} className="absolute bottom-0 right-0 bg-white text-[#805328] rounded-full p-0.5"/>
  </div>;
}
