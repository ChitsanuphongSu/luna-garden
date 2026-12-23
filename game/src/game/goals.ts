import {LAND_ZONES,HYBRID_CROPS,CROP_MAP} from './data';
import {getEffectiveGrowDays} from './engine';
import {count,reserved} from './lessons';
import type {GameState} from './types';

export function readyRecipe(s:GameState){
  return HYBRID_CROPS.find(c=>!s.almanac[c.id].discovered&&c.parents?.every(id=>count(s,id)>reserved(s,id)));
}

export function nextGardenGoal(s:GameState){
  const ripe=s.plots.filter(p=>p.zone<=s.unlockedZones&&p.cropId&&p.growthDays>=getEffectiveGrowDays(p,CROP_MAP[p.cropId])).length;
  if(ripe)return 'เก็บผักได้ '+ripe+' แปลง แล้วแวะดูออเดอร์ก่อนขาย';
  if(readyRecipe(s))
    return 'มีผักพอทดลองสูตรใหม่ ลองแวะเรือนผสมพันธุ์';
  const z=LAND_ZONES.find(x=>x.zone===s.unlockedZones+1);
  if(z)return s.coins>=z.price?'ขยายสวนได้แล้ว อย่าลืมเผื่อเงินซื้อเมล็ดด้วยนะ':'เก็บอีก '+(z.price-s.coins)+' เหรียญเพื่อเปิดโซน '+z.zone;
  return 'ดูเมล็ดประจำวันและคำใบ้สูตรที่ตลาดชุมชน';
}
