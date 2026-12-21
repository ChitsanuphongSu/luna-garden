import { Season, TimePhase } from '../../game/types';

export interface SkyGradient {
  top: string;
  bottom: string;
}

/**
 * A-3: Exact Sky Palettes (Season x TimePhase)
 */
export const SKY_PALETTES: Record<Season, Record<TimePhase, SkyGradient>> = {
  SPRING: {
    MORNING: { top: '#CFE8F3', bottom: '#FBEBD8' },
    AFTERNOON: { top: '#BFE0F2', bottom: '#EAF4E4' },
    EVENING: { top: '#F4C6B0', bottom: '#F9E3C4' },
    NIGHT: { top: '#3E4C7E', bottom: '#7C82B0' },
  },
  SUMMER: {
    MORNING: { top: '#BDE3F0', bottom: '#FFF1CC' },
    AFTERNOON: { top: '#A9D8F0', bottom: '#FFF6D8' },
    EVENING: { top: '#F6B98F', bottom: '#FCDDA6' },
    NIGHT: { top: '#34457A', bottom: '#6B78AE' },
  },
  AUTUMN: {
    MORNING: { top: '#E3D5C3', bottom: '#FBE3C2' },
    AFTERNOON: { top: '#D8E3EC', bottom: '#F8E4C8' },
    EVENING: { top: '#E9A27C', bottom: '#F6C99A' },
    NIGHT: { top: '#3B3A6B', bottom: '#7A6F9C' },
  },
  WINTER: {
    MORNING: { top: '#D5E4EE', bottom: '#F2F6F8' },
    AFTERNOON: { top: '#C8DDEC', bottom: '#EEF4F8' },
    EVENING: { top: '#D8BCCB', bottom: '#F1DCE0' },
    NIGHT: { top: '#2F3F6E', bottom: '#6F82AE' },
  },
};

/**
 * A-3: Exact Rolling Hills & Seasonal Details Palettes
 */
export const HILL_PALETTES: Record<
  Season,
  {
    far: string;
    mid: string;
    near: string;
    path: string;
    pathEdge: string;
    treeCanopy: string;
    treeHighlight: string;
    treeAccent: string;
    flowerA: string;
    flowerB: string;
  }
> = {
  SPRING: {
    far: '#B9D7B0',
    mid: '#A5CC9A',
    near: '#8FBE86',
    path: '#E7D4B4',
    pathEdge: '#CBB28D',
    treeCanopy: '#F4C5D1',
    treeHighlight: '#FDE4EA',
    treeAccent: '#86B97D',
    flowerA: '#FFFFFF',
    flowerB: '#B89EE0',
  },
  SUMMER: {
    far: '#A8D08F',
    mid: '#94C47B',
    near: '#7FB66A',
    path: '#E5CFA8',
    pathEdge: '#C6AC80',
    treeCanopy: '#69A863',
    treeHighlight: '#90C97E',
    treeAccent: '#528E4F',
    flowerA: '#F7D25C',
    flowerB: '#F29A63',
  },
  AUTUMN: {
    far: '#D9B77F',
    mid: '#C9A068',
    near: '#B58A55',
    path: '#E4CCA9',
    pathEdge: '#C09F76',
    treeCanopy: '#DE8556',
    treeHighlight: '#F2B86B',
    treeAccent: '#C55B48',
    flowerA: '#D9734E',
    flowerB: '#EFC980',
  },
  WINTER: {
    far: '#E4EBF0',
    mid: '#D6E0E8',
    near: '#C7D4DE',
    path: '#DFD9CE',
    pathEdge: '#B9B3A8',
    treeCanopy: '#EBF2F7',
    treeHighlight: '#FFFFFF',
    treeAccent: '#9FB6C7',
    flowerA: '#FFFFFF',
    flowerB: '#D96B78',
  },
};

export const TIME_PHASES: TimePhase[] = ['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT'];

/** Sun / Moon position along sky arc in 1600x900 SVG coordinate space */
export const CELESTIAL_ARC: Record<
  TimePhase,
  { x: number; y: number; isMoon: boolean }
> = {
  MORNING: { x: 320, y: 175, isMoon: false },
  AFTERNOON: { x: 800, y: 105, isMoon: false },
  EVENING: { x: 1260, y: 185, isMoon: false },
  NIGHT: { x: 1180, y: 120, isMoon: true },
};
