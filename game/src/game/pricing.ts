import type {CropDef,GameState} from './types';
import {GAME_ECONOMY} from './data';

export function sellBreakdown(
  crop: CropDef,
  quality: 'normal' | 'golden',
  state: Pick<GameState, 'tools' | 'placedDecors' | 'pets' | 'permanentSellBonus' | 'season'>
) {
  const bonuses: { label: string; amount: number }[] = [];
  const add = (label: string, amount: number) => bonuses.push({ label, amount });
  if (quality === 'golden') add('เกรดดาว', GAME_ECONOMY.goldenSellMultiplier - 1);
  if (state.tools.basket === 2) add('ตะกร้าระดับ 2', GAME_ECONOMY.basketLv2SellBonus);
  if (state.tools.basket === 3) add('ตะกร้าระดับ 3', GAME_ECONOMY.basketLv3SellBonus);
  if (state.placedDecors.includes('rose_arch')) add('ซุ้มกุหลาบ', GAME_ECONOMY.roseArchSellBonus);
  if (state.pets.pangpond.owned) add('ปังปอนด์', GAME_ECONOMY.pangpondSellBonus);
  if (state.permanentSellBonus) add('โบนัสถาวรจากสมุด', state.permanentSellBonus);
  if (!crop.isHybrid && crop.seasons.includes(state.season)) add('พืชประจำฤดู', GAME_ECONOMY.inSeasonSellBonus);
  const total = bonuses.reduce((sum, bonus) => sum + bonus.amount, 1);
  const multiplier = Math.min(GAME_ECONOMY.maxSellMultiplier, total);
  return {
    bonuses, multiplier, total,
    capped: total >= GAME_ECONOMY.maxSellMultiplier,
    price: Math.round(crop.sellPrice * multiplier),
  };
}

export function getSellPrice(...args: Parameters<typeof sellBreakdown>) {
  return sellBreakdown(...args).price;
}
