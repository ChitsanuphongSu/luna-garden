import {LAND_ZONES,HYBRID_CROPS,CROP_MAP} from './data';
import {getEffectiveGrowDays, milestoneCount} from './engine';
import {hearts, ids, levels} from './village';
import {residents} from './residents';
import {unreserved} from './lessons';
import type {GameState} from './types';

export function readyRecipe(s:GameState){
  return HYBRID_CROPS.find(c=>!s.almanac[c.id].discovered&&c.parents?.every(id=>unreserved(s,id)>0));
}

export function nextGardenGoal(s:GameState){
  const ripe=s.plots.filter(p=>p.zone<=s.unlockedZones&&p.cropId&&p.growthDays>=getEffectiveGrowDays(p,CROP_MAP[p.cropId])).length;
  const hybrid = HYBRID_CROPS.some(c => s.almanac[c.id]?.discovered);
  const zone = LAND_ZONES.find(x => x.zone === s.unlockedZones + 1);
  if (!hybrid) {
    const recipe = readyRecipe(s);
    if (recipe) return 'ลองผสม ' + recipe.parents!.map(id => CROP_MAP[id].nameTh).join(' กับ ') + ' ที่เรือนกระจก';
    if (ripe && s.unlockedZones === 1) return 'เก็บผักได้ '+ripe+' แปลง แล้วแวะดูออเดอร์ก่อนขาย';
    if (s.unlockedZones > 1) return 'เตรียมแครอทกับสตรอว์เบอร์รีอย่างละ 1 ชิ้นสำหรับลูกผสมแรก';
  } else {
    const known = milestoneCount(s.almanac, 8);
    if (known < 8) return 'เติมสมุดพันธุ์พืชชุดดั้งเดิมให้ครบ 8 พันธุ์ ตอนนี้พบแล้ว ' + known + '/8';
    if (!s.placedDecors.length) return s.ownedDecors.length
      ? 'เปิดจัดสวนแล้ววางของตกแต่งจากคลัง 1 ชิ้น'
      : 'เลือกของตกแต่งชิ้นแรกที่ร้านหรือแลกด้วยแสตมป์ แล้วนำไปวางในสวน';
    const friend = ids.filter(id => !hearts(s.bonds[id].score))
      .sort((a, b) => s.bonds[b].score - s.bonds[a].score)[0];
    if (friend) return 'ทักหรือให้ของขวัญ' + residents[friend][0] + ' เพื่อให้ได้หัวใจดวงแรก (' + s.bonds[friend].score + '/' + levels[1] + ')';
  }
  if (zone) return s.coins >= zone.price ? 'ขยายสวนได้แล้ว อย่าลืมเผื่อเงินซื้อเมล็ดด้วยนะ' :
    'เก็บอีก ' + (zone.price - s.coins) + ' เหรียญเพื่อเปิดโซน ' + zone.zone;
  return 'ดูเมล็ดประจำวันและคำใบ้สูตรที่ตลาดชุมชน';
}
