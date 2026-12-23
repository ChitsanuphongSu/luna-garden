import type {CropDef,GameState} from './types';
import {GAME_ECONOMY} from './data';

export function getSellPrice(
  crop: CropDef,
  quality: 'normal' | 'golden',
  state: Pick<GameState, 'tools' | 'placedDecors' | 'pets' | 'permanentSellBonus' | 'season'>
): number {
  let mult = 1;
  if (quality === 'golden') mult *= GAME_ECONOMY.goldenSellMultiplier;
  if (state.tools.basket === 2) mult += GAME_ECONOMY.basketLv2SellBonus;
  if (state.tools.basket === 3) mult += GAME_ECONOMY.basketLv3SellBonus;
  if (state.placedDecors.includes('rose_arch')) mult += GAME_ECONOMY.roseArchSellBonus;
  if (state.pets.pangpond.owned) mult += GAME_ECONOMY.pangpondSellBonus;
  mult += state.permanentSellBonus;
  if (!crop.isHybrid && crop.seasons.includes(state.season)) {
    mult += GAME_ECONOMY.inSeasonSellBonus;
  }
  const cappedMult = Math.min(GAME_ECONOMY.maxSellMultiplier, mult);
  return Math.round(crop.sellPrice * cappedMult);
}
