export type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'DAY_SUMMARY';

export type Season = 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER';

export type TimePhase = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT';

export type WeatherType = 'SUNNY' | 'CLOUDY' | 'RAINY' | 'STARFALL';

export type ToolId = 'HOE' | 'WATER' | 'HARVEST' | 'SEED' | 'FERTILIZER' | 'DECOR';

export type ModalTab = 'CREEK' | 'STALL' | 'COMMUNITY' | 'REWARDS' | 'LAYOUT' | 'NONE' | 'SHOP' | 'ORDERS' | 'HYBRID' | 'ALMANAC' | 'SETTINGS';

export type CropQuality = 'normal' | 'golden';

export type DecorSlotId =
  | 'slot_0'
  | 'slot_1'
  | 'slot_2'
  | 'slot_3'
  | 'slot_4'
  | 'slot_5';

export interface CropDef {
  rarity:'common'|'uncommon'|'rare'|'legendary';
  unlockRule:'shop'|'discovery';
  modelId:string;
  id: string;
  nameTh: string;
  nameEn: string;
  isHybrid: boolean;
  seasons: Season[]; // Favorite seasons (in-season uses normal growDays & +10% sell price; off-season adds +1 growDay)
  growDays: number;
  seedPrice: number;
  sellPrice: number;
  description: string;
  riddle?: string;
  parents?: [string, string]; // Deterministic recipe for hybrids
  palette: {
    primary: string;
    secondary: string;
    leaf: string;
    accent: string;
  };
}

export interface PlotTile {
  index: number; // Local to area
  areaId?: "garden"|"creek";
  tileId?: number;
  col: number;
  row: number;
  zone: 1 | 2 | 3 | 4;
  tilled: boolean;
  watered: boolean;
  fertilized: boolean;
  cropId: string | null;
  growthDays: number;
  seasonPenalty: 0 | 1; // Set at planting time (0 = in-season or hybrid, 1 = off-season)
  quality: CropQuality;
}

export interface ToolLevels {
  hoe: 1 | 2 | 3;
  water: 1 | 2 | 3;
  basket: 1 | 2 | 3;
}

export interface PetDef {
  id: 'mochi' | 'pangpond' | 'marmalade';
  nameTh: string;
  speciesTh: string;
  price: number;
  abilityTh: string;
  petBonusTh: string;
  color: string;
}

export interface PetState {
  id: 'mochi' | 'pangpond' | 'marmalade';
  owned: boolean;
  pettedToday: boolean;
  affection: number;
  x: number;
  y: number;
  facing: 'left' | 'right';
}

export interface DecorDef {
  collection?:number; icon?:string; width?:number;
  id: string;
  nameTh: string;
  price: number;
  buffTh: string;
  slotIndex: number; // 0..5 scenic slots
}

export interface CustomerOrder {
  id: string;
  customerName: string;
  customerRole: string;
  avatarKey: 'grandma' | 'bear' | 'duck' | 'uncle' | 'pip';
  requestText: string;
  items: { cropId: string; count: number }[];
  rewardCoins: number;
  rewardFertilizer: number;
  rewardSeedId?: string;
  rewardSeedCount?: number;
}

export interface AlmanacEntry {
  discovered: boolean;
  harvestedCount: number;
  bestQuality: CropQuality | null;
}

export interface AlmanacMilestone {
  id: string;
  targetCount: number;
  titleTh: string;
  rewardLabelTh: string;
  rewardCoins: number;
  rewardFertilizer?: number;
  rewardMaxEnergy?: number;
  rewardSeedId?: string;
  rewardSeedCount?: number;
  rewardSellBonus?: number;
}

export interface FloatingFeedback {
  id: number;
  plotIndex?: number;
  text: string;
  tone: 'coin' | 'grow' | 'water' | 'magic' | 'warn';
  x?: number;
  y?: number;
}

export interface PlotActionEffect {
  automatic?: boolean;
  golden?: boolean;
  id: number;
  plotIndex: number;
  kind: 'hoe' | 'plant' | 'water' | 'harvest' | 'fertilizer';
  cropId?: string;
}

export interface DaySummaryReport {
  completedDay: number;
  completedSeason: Season;
  newDay: number;
  newSeason: Season;
  seasonChanged: boolean;
  newWeather: WeatherType;
  nextTomorrowWeather: WeatherType;
  cropsMaturedCount: number;
  cropsGrewCount: number;
  coinsEarnedToday: number;
  harvestedCountToday: number;
  ordersCompletedToday: number;
  petNotes: string[];
  weatherNote: string;
  mochiWateredPlots: number[];
  unlockNotes: string[];
  businessNotes?: string[];
}

export interface GameState {
  journal:import('./stories').Journal;
  business:import('./business').Business;
  market:import('./market').Market;
  avatar: import('./avatar').Avatar | null;
  locationId: import('./village').Location;
  visited: import('./village').Door[];
  spawnId: string;
  bonds: import('./village').Bonds;
  saveVersion: number;
  screen: GameScreen;
  day: number; // 1..∞
  dayOfSeason: number; // 1..7
  season: Season;
  timePhase: TimePhase;
  weather: WeatherType;
  tomorrowWeather: WeatherType;
  coins: number;
  energy: number;
  maxEnergy: number;
  unlockedZones: number; // 1..4
  plots: PlotTile[];
  seeds: Record<string, number>;
  harvested: Record<string, { normal: number; golden: number }>;
  fertilizerCount: number;
  tools: ToolLevels;
  waterLv3Uses: number;
  pets: Record<'mochi' | 'pangpond' | 'marmalade', PetState>;
  ownedDecors: string[];
  placements:import('./layout').Placement[];
  rewards:import('./rewards').Rewards;
  layoutNotice?:string;
  placedDecors: string[];
  decorSlots: Record<string, string>; // slotId (e.g. 'slot_0') -> decorId
  orders: CustomerOrder[];
  ordersCompletedTotal: number;
  almanac: Record<string, AlmanacEntry>;
  claimedMilestones: string[];
  permanentSellBonus: number;
  breedFailCount: number;
  firstBreedRefundUsed: boolean;
  triedPairs: string[]; // Canonical sorted 'cropA|cropB' keys of failed attempts
  lesson: import('./lessons').Lesson;
  board: import('./lessons').Board;
  activeTool: ToolId;
  selectedSeedId: string;
  activeModal: ModalTab;
  soundEnabled: boolean;
  todayStats: {
    coinsEarned: number;
    ordersCompleted: number;
    harvestedCount: number;
  };
  lastDaySummary: DaySummaryReport | null;
  hybridDiscoveryBanner: {
    cropId: string;
    isNew: boolean;
    bonusSeed: boolean;
    fertilizerBonus?: boolean;
    totalSeeds?: number;
  } | null;
}
