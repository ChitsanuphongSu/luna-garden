import {areas} from './data';
import type {GameState, PlotTile} from './types';

export function getAffectedIndices(
  centerIndex: number,
  level: 1 | 2 | 3,
  plots: PlotTile[],
  unlockedZones: number
): number[] {
  const center = plots[centerIndex];
  if (!center || center.zone > unlockedZones) return [];

  const {width,height}=areas[center.areaId??'garden'];
  if (level === 1) return [centerIndex];

  const result: number[] = [];
  if (level === 2) {
    for (let dc = -1; dc <= 1; dc++) {
      const c = center.col + dc;
      if (c >= 0 && c < width) {
        const idx = center.row * width + c;
        if (plots[idx] && plots[idx].areaId===center.areaId && plots[idx].zone <= unlockedZones) {
          result.push(idx);
        }
      }
    }
    return result;
  }

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = center.row + dr;
      const c = center.col + dc;
      if (r >= 0 && r < height && c >= 0 && c < width) {
        const idx = r * width + c;
        if (plots[idx] && plots[idx].areaId===center.areaId && plots[idx].zone <= unlockedZones) {
          result.push(idx);
        }
      }
    }
  }
  return result;
}

export function hoePlan(state: GameState, center: number) {
  const {plots, tools, unlockedZones} = state;
  const untilled = getAffectedIndices(center, tools.hoe, plots, unlockedZones)
    .filter(i => !plots[i].tilled);
  const energyCost = untilled.length === 0 ? 0 : tools.hoe === 3 && untilled.length > 1 ? 2 : 1;
  return {untilled, energyCost};
}
