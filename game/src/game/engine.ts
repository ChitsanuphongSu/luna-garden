import {blankJournal,restoreJournal} from './stories';
import {residents} from './residents';
import {getSellPrice} from './pricing';
export {getSellPrice} from './pricing';
import {areas} from './data';
import {newBusiness,restoreBusiness,settle} from './business';
import {repair,commitLayout,legacySlots} from './layout';
import {restoreRewards} from './rewards';
import {marketFor} from './market';
import {lesson,restoreLesson,restoreBoard,reserved,pair,unreserved} from './lessons';
import {bonds,restoreLocation,visitedDoors} from './village';
import {normalizeAvatar} from './avatar';
import {
  ALMANAC_MILESTONES,originalIds,
  BASE_CROPS,
  CROP_MAP,
  CROPS,
  CUSTOMERS,
  DAYS_PER_SEASON,
  DECORATIONS,
  GAME_ECONOMY,
  HYBRID_CROPS,
  LAND_ZONES,
  PETS,
  SEASON_ORDER,
  TOOL_UPGRADES,
  isCropInSeason,
  getUnitSeedPrice,
  createInitialPlots,
  findHybridRecipe,
  getPairKey,
} from './data';
import {
  AlmanacEntry,
  CropDef,
  CustomerOrder,
  DaySummaryReport,
  GameState,
  PetState,
  PlotTile,
  Season,
  TimePhase,
  ToolId,
  WeatherType,
} from './types';

export const CURRENT_SAVE_VERSION = 3;
export const SAVE_STORAGE_KEY = 'luna-garden-save-v3';
export const LEGACY_SAVE_STORAGE_KEY = 'luna_garden_save_v1';

const VALID_SEASONS: Season[] = ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'];
const VALID_TIME_PHASES: TimePhase[] = ['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT'];
const VALID_WEATHERS: WeatherType[] = ['SUNNY', 'CLOUDY', 'RAINY', 'STARFALL'];
const VALID_TOOLS: ToolId[] = ['HOE', 'WATER', 'HARVEST', 'SEED', 'FERTILIZER', 'DECOR'];

export function getDefaultSlotIdForDecor(decorId: string): string {
  const def = DECORATIONS.find((d) => d.id === decorId);
  return `slot_${def ? def.slotIndex : 0}`;
}

export function rollWeather(season: Season): WeatherType {
  const r = Math.random();
  if (r < 0.12) return 'STARFALL';
  if (season === 'SPRING') {
    if (r < 0.44) return 'RAINY';
    if (r < 0.72) return 'SUNNY';
    return 'CLOUDY';
  }
  if (season === 'SUMMER') {
    if (r < 0.3) return 'RAINY';
    if (r < 0.78) return 'SUNNY';
    return 'CLOUDY';
  }
  if (season === 'AUTUMN') {
    if (r < 0.36) return 'RAINY';
    if (r < 0.68) return 'CLOUDY';
    return 'SUNNY';
  }
  // WINTER
  if (r < 0.34) return 'RAINY';
  if (r < 0.7) return 'CLOUDY';
  return 'SUNNY';
}

export { getTimePhaseFromEnergy } from './sky';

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

export {isCropInSeason} from './data';

/** C-1: Single source of truth for effective grow days (base + off-season penalty locked at planting) */
export function getEffectiveGrowDays(
  plot: Pick<PlotTile, 'seasonPenalty'>,
  crop: Pick<CropDef, 'growDays'>
): number {
  return crop.growDays + (plot.seasonPenalty ?? 0);
}

/** C-1: Single source of truth for seed pricing (off-season x1.35 ceil, 5-pack 5% off) */
export {getUnitSeedPrice} from './data';

export function getSeedPrice(crop: CropDef, season: Season, qty = 1): number {
  const unit = getUnitSeedPrice(crop, season);
  return qty === 5
    ? Math.round(unit * 5 * (1 - GAME_ECONOMY.seedFivePackDiscount))
    : unit * qty;
}

/** C-2: Canonical pair key for tracking failed hybrid combinations */
export {getPairKey};

/** Phase D-5: Stacked sell price multiplier capped at GAME_ECONOMY.maxSellMultiplier (x2.2) */


export function getGoldenChance(state: GameState, fertilized: boolean): number {
  let chance = GAME_ECONOMY.baseGoldenChance;
  if (fertilized) chance += GAME_ECONOMY.fertilizerGoldenBonus;
  if (state.tools.basket === 3) chance += GAME_ECONOMY.basketLv3GoldenBonus;
  if (state.pets.marmalade.owned) chance += GAME_ECONOMY.marmaladeGoldenBonus;
  if (state.placedDecors.includes('scarecrow')) chance += GAME_ECONOMY.scarecrowGoldenBonus;
  if (state.weather === 'STARFALL') chance += GAME_ECONOMY.starfallGoldenBonus;
  return Math.min(GAME_ECONOMY.maxGoldenChance, chance);
}

export function getTotalHarvestedOfCrop(
  harvested: Record<string, { normal: number; golden: number }>,
  cropId: string
): number {
  const entry = harvested[cropId];
  if (!entry) return 0;
  return entry.normal + entry.golden;
}

let orderSequence = 0;

function nextOrderId(existing: readonly CustomerOrder[]) {
  let id: string;
  do {
    id = `ord_${Date.now()}_${++orderSequence}`;
  } while (existing.some(order => order.id === id));
  return id;
}

export function refreshOrder(state: GameState, orderId: string): GameState {
  if (state.coins < GAME_ECONOMY.orderRefreshCost || !state.orders.some(o => o.id === orderId)) return state;
  const available = CUSTOMERS.filter(customer => !state.orders.some(order =>
    order.avatarKey === customer.avatarKey || order.customerName === customer.customerName));
  if (!available.length) return state;
  const customer = available[Math.floor(Math.random() * available.length)];
  const discovered = Object.keys(state.almanac).filter(id => state.almanac[id].discovered);
  const replacement = generateCustomerOrder(state.season, discovered, CUSTOMERS.indexOf(customer), state.orders);
  return {
    ...state,
    coins: state.coins - GAME_ECONOMY.orderRefreshCost,
    orders: state.orders.map(order => order.id === orderId ? replacement : order),
  };
}

export function generateCustomerOrder(
  season: Season,
  discoveredIds: string[],
  orderCounter: number,
  existing: readonly CustomerOrder[] = []
): CustomerOrder {
  const customer = CUSTOMERS[orderCounter % CUSTOMERS.length];
  const greeting =
    customer.greetings[Math.floor(Math.random() * customer.greetings.length)];

  const seasonalBase = BASE_CROPS.filter((c) => c.seasons.includes(season));
  const discoveredHybrids = HYBRID_CROPS.filter((c) => discoveredIds.includes(c.id));

  const items: { cropId: string; count: number }[] = [];

  const includeHybrid =
    discoveredHybrids.length > 0 && (customer.avatarKey === 'pip' || Math.random() < 0.35);

  if (includeHybrid) {
    const h = discoveredHybrids[Math.floor(Math.random() * discoveredHybrids.length)];
    items.push({ cropId: h.id, count: 1 + (Math.random() < 0.3 ? 1 : 0) });
    const b = seasonalBase[Math.floor(Math.random() * seasonalBase.length)];
    if (b) {
      items.push({ cropId: b.id, count: 1 + Math.floor(Math.random() * 2) });
    }
  } else {
    const shuffled = [...seasonalBase].sort(() => Math.random() - 0.5);
    const first = shuffled[0] ?? BASE_CROPS[0];
    items.push({ cropId: first.id, count: 2 + Math.floor(Math.random() * 2) });
    if (shuffled[1] && Math.random() < 0.65) {
      items.push({ cropId: shuffled[1].id, count: 1 + Math.floor(Math.random() * 2) });
    }
  }

  const baseValue = items.reduce((sum, it) => {
    const c = CROP_MAP[it.cropId];
    return sum + (c ? c.sellPrice * it.count : 30 * it.count);
  }, 0);

  const orderMult = includeHybrid
    ? GAME_ECONOMY.orderHybridMultiplier
    : GAME_ECONOMY.orderBaseMultiplier;
  const rewardCoins = Math.round(baseValue * orderMult);
  const rewardFertilizer = Math.random() < 0.45 ? 1 : 0;

  let rewardSeedId: string | undefined;
  let rewardSeedCount: number | undefined;
  if (Math.random() < 0.45) {
    const pick = seasonalBase[Math.floor(Math.random() * seasonalBase.length)];
    if (pick) {
      rewardSeedId = pick.id;
      rewardSeedCount = 2;
    }
  }

  return {
    id: nextOrderId(existing),
    customerName: customer.customerName,
    customerRole: customer.customerRole,
    avatarKey: customer.avatarKey,
    requestText: greeting,
    items,
    rewardCoins,
    rewardFertilizer,
    rewardSeedId,
    rewardSeedCount,
  };
}

export function createInitialAlmanac(): Record<string, AlmanacEntry> {
  const almanac: Record<string, AlmanacEntry> = {};
  CROPS.forEach((c) => {
    almanac[c.id] = {
      discovered: false,
      harvestedCount: 0,
      bestQuality: null,
    };
  });
  return almanac;
}

export function createNewGameState(): GameState {
  const season: Season = 'SPRING';
  const weather: WeatherType = 'SUNNY';
  const tomorrowWeather = rollWeather(season);
  const plots = createInitialPlots();

  plots[6] = {
    ...plots[6],
    tilled: true,
    watered: false,
    cropId: 'radish',
    growthDays: CROP_MAP.radish.growDays,
    seasonPenalty: 0,
    quality: 'normal',
  };
  plots[7] = {
    ...plots[7],
    tilled: true,
    watered: false,
    cropId: 'carrot',
    growthDays: 1,
    seasonPenalty: 0,
    quality: 'normal',
  };

  return {
    journal:blankJournal(),saveVersion: CURRENT_SAVE_VERSION,
    avatar: null,
    bonds:bonds(),
    visited:['garden'],
    locationId: 'garden',
    spawnId: 'entrance',
    screen: 'TITLE_MENU',
    day: 1,
    dayOfSeason: 1,
    season,
    timePhase: 'MORNING',
    weather,
    tomorrowWeather,
    coins: GAME_ECONOMY.startingCoins,
    energy: GAME_ECONOMY.startingEnergy,
    maxEnergy: GAME_ECONOMY.startingEnergy,
    unlockedZones: 1,
    plots,
    seeds: {
      radish: 4,
      carrot: 3,
      strawberry: 2,
    },
    harvested: {},
    fertilizerCount: 2,
    tools: {
      hoe: 1,
      water: 1,
      basket: 1,
    },
    waterLv3Uses: 0,
    pets: {
      mochi: {
        id: 'mochi',
        owned: true,
        pettedToday: false,
        affection: 1,
        x: 16,
        y: 78,
        facing: 'right',
      },
      pangpond: {
        id: 'pangpond',
        owned: false,
        pettedToday: false,
        affection: 0,
        x: 82,
        y: 76,
        facing: 'left',
      },
      marmalade: {
        id: 'marmalade',
        owned: false,
        pettedToday: false,
        affection: 0,
        x: 78,
        y: 22,
        facing: 'left',
      },
    },
    rewards:restoreRewards(),placements:[],
    ownedDecors: [],
    placedDecors: [],
    decorSlots: {},
    orders: [
      generateCustomerOrder(season, [], 0),
      generateCustomerOrder(season, [], 1),
      generateCustomerOrder(season, [], 2),
    ],
    ordersCompletedTotal: 0,
    almanac: createInitialAlmanac(),
    claimedMilestones: [],
    permanentSellBonus: 0,
    breedFailCount: 0,
    firstBreedRefundUsed: false,
    triedPairs: [],
    business:newBusiness(),
    market:marketFor(1),lesson:lesson(),board:{},
    activeTool: 'HARVEST',
    selectedSeedId: 'radish',
    activeModal: 'NONE',
    soundEnabled: true,
    todayStats: {
      coinsEarned: 0,
      ordersCompleted: 0,
      harvestedCount: 0,
    },
    lastDaySummary: null,
    hybridDiscoveryBanner: null,
  };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function toSafeNumber(v: unknown, fallback: number, min = 0, max = 1_000_000_000): number {
  // Leave room for inventory additions, price multiplication and combined stacks.
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(v)));
}

function toSafeToolLevel(v: unknown, fallback: 1 | 2 | 3): 1 | 2 | 3 {
  return v === 1 || v === 2 || v === 3 ? v : fallback;
}

/**
 * A-0: Deep-merges raw saved JSON with fresh defaults, migrates v1 placedDecors
 * into decorSlots (slotId -> decorId), validates field types, and strips transient UI state.
 */
export function migrateSave(raw: unknown): GameState {
  const defaults = createNewGameState();
  if (!isPlainObject(raw)) return defaults;

  const rawPlots = raw.plots;
  if (!Array.isArray(rawPlots) || rawPlots.length !== defaults.plots.length) {
    return defaults;
  }

  const mergePlots = (templates:PlotTile[],rawPlots:unknown[]):PlotTile[] => templates.map((defPlot, idx) => {
    const candidate = rawPlots[idx];
    if (!isPlainObject(candidate)) return defPlot;
    const cropId =
      typeof candidate.cropId === 'string' && CROP_MAP[candidate.cropId]
        ? candidate.cropId
        : null;
    const seasonPenalty: 0 | 1 = cropId && candidate.seasonPenalty === 1 ? 1 : 0;
    const maxGrowDays = cropId
      ? getEffectiveGrowDays({ seasonPenalty }, CROP_MAP[cropId])
      : 0;
    return {
      ...defPlot,
      tilled: typeof candidate.tilled === 'boolean' ? candidate.tilled : defPlot.tilled,
      watered: typeof candidate.watered === 'boolean' ? candidate.watered : false,
      fertilized: typeof candidate.fertilized === 'boolean' ? candidate.fertilized : false,
      cropId,
      growthDays: cropId
        ? Math.min(toSafeNumber(candidate.growthDays, 0, 0), maxGrowDays)
        : 0,
      seasonPenalty,
      quality: candidate.quality === 'golden' ? 'golden' : 'normal',
    };
  });

  const mergedPlots=mergePlots(defaults.plots,rawPlots);
  const season: Season = VALID_SEASONS.includes(raw.season as Season)
    ? (raw.season as Season)
    : defaults.season;

  const timePhase: TimePhase = VALID_TIME_PHASES.includes(raw.timePhase as TimePhase)
    ? (raw.timePhase as TimePhase)
    : defaults.timePhase;

  const weather: WeatherType = VALID_WEATHERS.includes(raw.weather as WeatherType)
    ? (raw.weather as WeatherType)
    : defaults.weather;

  const tomorrowWeather: WeatherType = VALID_WEATHERS.includes(
    raw.tomorrowWeather as WeatherType
  )
    ? (raw.tomorrowWeather as WeatherType)
    : defaults.tomorrowWeather;

  // Almanac merge
  const mergedAlmanac = createInitialAlmanac();
  if (isPlainObject(raw.almanac)) {
    for (const cropId of Object.keys(mergedAlmanac)) {
      const entry = raw.almanac[cropId];
      if (isPlainObject(entry)) {
        mergedAlmanac[cropId] = {
          discovered: Boolean(entry.discovered),
          harvestedCount: toSafeNumber(entry.harvestedCount, 0, 0),
          bestQuality:
            entry.bestQuality === 'golden' || entry.bestQuality === 'normal'
              ? entry.bestQuality
              : null,
        };
      }
    }
  }

  // Pets merge
  const rawPets = isPlainObject(raw.pets) ? raw.pets : {};
  const mergePet = (id: 'mochi' | 'pangpond' | 'marmalade'): PetState => {
    const defPet = defaults.pets[id];
    const p = rawPets[id];
    if (!isPlainObject(p)) return defPet;
    return {
      ...defPet,
      owned: typeof p.owned === 'boolean' ? p.owned : defPet.owned,
      pettedToday: typeof p.pettedToday === 'boolean' ? p.pettedToday : false,
      affection: toSafeNumber(p.affection, defPet.affection, 0),
    };
  };

  // Tools merge
  const rawTools = isPlainObject(raw.tools) ? raw.tools : {};
  const mergedTools = {
    hoe: toSafeToolLevel(rawTools.hoe, 1),
    water: toSafeToolLevel(rawTools.water, 1),
    basket: toSafeToolLevel(rawTools.basket, 1),
  };

  // Decorations + A-0 slot migration (slotId -> decorId)
  const validDecorIds = new Set(DECORATIONS.map((d) => d.id));
  const ownedDecors = Array.isArray(raw.ownedDecors)
    ? raw.ownedDecors.filter((id): id is string => typeof id === 'string' && validDecorIds.has(id))
    : [];

  const decorSlots: Record<string, string> = {};
  if (isPlainObject(raw.decorSlots) && Object.keys(raw.decorSlots).length > 0) {
    for (const [slotId, decorId] of Object.entries(raw.decorSlots)) {
      if (
        typeof decorId === 'string' &&
        validDecorIds.has(decorId) &&
        validSlot(slotId) && !Object.values(decorSlots).includes(decorId) && ownedDecors.includes(decorId)
      ) {
        decorSlots[slotId] = decorId;
      }
    }
  } else if (Array.isArray(raw.placedDecors)) {
    // Migrate v1 placedDecors into decorSlots using each decor's canonical slotIndex
    for (const decorId of raw.placedDecors) {
      if (typeof decorId === 'string' && validDecorIds.has(decorId) && ownedDecors.includes(decorId)) {
        const slotId = getDefaultSlotIdForDecor(decorId);
        decorSlots[slotId] = decorId;
      }
    }
  }

  const {list:placements,removed}=repair(Array.isArray(raw.placements)&&raw.placements.length?raw.placements:undefined,decorSlots,ownedDecors);
  const placedDecors=placements.map(p=>p.decorId);
  const dayVal = toSafeNumber(raw.day, defaults.day, 1, Number.MAX_SAFE_INTEGER);
  const rewards=restoreRewards(raw.rewards as GameState['rewards'], undefined, dayVal);
  if(!raw.rewards||(raw.board as GameState["board"])?.bouquet?.claimed)rewards.rose=true;
  if((raw.board as GameState["board"])?.basket?.claimed)rewards.basket=true;
  if(!raw.rewards&&raw.tutorialStep==null&&(raw.lesson as GameState['lesson'])?.status!=='active')rewards.petTip=true;

  // Seeds & Harvested merge
  const seeds: Record<string, number> = {};
  if (isPlainObject(raw.seeds)) {
    for (const [k, v] of Object.entries(raw.seeds)) {
      if (CROP_MAP[k]) {
        const qty = toSafeNumber(v, 0, 0);
        if (qty > 0) seeds[k] = qty;
      }
    }
  } else {
    Object.assign(seeds, defaults.seeds);
  }

  const harvested: Record<string, { normal: number; golden: number }> = {};
  if (isPlainObject(raw.harvested)) {
    for (const [k, v] of Object.entries(raw.harvested)) {
      if (CROP_MAP[k] && isPlainObject(v)) {
        const normal = toSafeNumber(v.normal, 0, 0);
        const golden = toSafeNumber(v.golden, 0, 0);
        if (normal > 0 || golden > 0) {
          harvested[k] = { normal, golden };
        }
      }
    }
  }

  const rawOrders = Array.isArray(raw.orders) && raw.orders.length > 0
    ? (raw.orders as CustomerOrder[]).filter(
        (o) => isPlainObject(o) && typeof o.id === 'string' && Array.isArray(o.items)
      )
    : defaults.orders;

  const seenOrders = new Set<string>();
  const restoredOrders = rawOrders.map(order => {
    const id = seenOrders.has(order.id) ? nextOrderId(rawOrders) : order.id;
    seenOrders.add(id);
    return id === order.id ? order : { ...order, id };
  });

  const rawStats = isPlainObject(raw.todayStats) ? raw.todayStats : {};
  const hadBed=Array.isArray(raw.placements)?Array.isArray(raw.placedDecors)&&raw.placedDecors.includes('flower_bed'):ownedDecors.includes('flower_bed');
  const maxEnergy=Math.max(10,toSafeNumber(raw.maxEnergy,defaults.maxEnergy,10)+
    (Number(placedDecors.includes('flower_bed'))-Number(hadBed))*GAME_ECONOMY.flowerBedMaxEnergy);
  const energy = Math.min(maxEnergy, toSafeNumber(raw.energy, maxEnergy, 0));

  const activeTool: ToolId = VALID_TOOLS.includes(raw.activeTool as ToolId)
    ? (raw.activeTool as ToolId)
    : defaults.activeTool;

  const selectedSeedId =
    typeof raw.selectedSeedId === 'string' && CROP_MAP[raw.selectedSeedId]
      ? raw.selectedSeedId
      : defaults.selectedSeedId;

  const ordersCompletedVal = toSafeNumber(raw.ordersCompletedTotal, 0, 0);

  // C-4: Preserve Day Summary across reloads if player closed during DAY_SUMMARY
  let restoredSummary: DaySummaryReport | null = null;
  if (raw.screen === 'DAY_SUMMARY' && isPlainObject(raw.lastDaySummary)) {
    const s = raw.lastDaySummary;
    const sCompletedSeason = VALID_SEASONS.includes(s.completedSeason as Season)
      ? (s.completedSeason as Season)
      : season;
    const sNewSeason = VALID_SEASONS.includes(s.newSeason as Season)
      ? (s.newSeason as Season)
      : season;
    const sNewWeather = VALID_WEATHERS.includes(s.newWeather as WeatherType)
      ? (s.newWeather as WeatherType)
      : weather;
    const sTomorrowWeather = VALID_WEATHERS.includes(s.nextTomorrowWeather as WeatherType)
      ? (s.nextTomorrowWeather as WeatherType)
      : tomorrowWeather;

    restoredSummary = {
      completedDay: toSafeNumber(s.completedDay, Math.max(1, dayVal - 1), 1),
      completedSeason: sCompletedSeason,
      newDay: toSafeNumber(s.newDay, dayVal, 1),
      newSeason: sNewSeason,
      seasonChanged: Boolean(s.seasonChanged),
      newWeather: sNewWeather,
      nextTomorrowWeather: sTomorrowWeather,
      cropsMaturedCount: toSafeNumber(s.cropsMaturedCount, 0, 0),
      cropsGrewCount: toSafeNumber(s.cropsGrewCount, 0, 0),
      coinsEarnedToday: toSafeNumber(s.coinsEarnedToday, 0, 0),
      harvestedCountToday: toSafeNumber(s.harvestedCountToday, 0, 0),
      ordersCompletedToday: toSafeNumber(s.ordersCompletedToday, 0, 0),
      petNotes: Array.isArray(s.petNotes)
        ? s.petNotes.filter((n): n is string => typeof n === 'string')
        : [],
      businessNotes:Array.isArray(s.businessNotes)?s.businessNotes.filter((n):n is string=>typeof n==='string'):[],
      weatherNote: typeof s.weatherNote === 'string' ? s.weatherNote : '',
      mochiWateredPlots: Array.isArray(s.mochiWateredPlots)
        ? s.mochiWateredPlots.filter((i): i is number => typeof i === 'number')
        : [],
      unlockNotes: Array.isArray(s.unlockNotes)
        ? s.unlockNotes.filter((n): n is string => typeof n === 'string')
        : [],
    };
  }

  const business=restoreBusiness(raw.business,dayVal,mergePlots);
  const restored:GameState={
    ...defaults,
    saveVersion: CURRENT_SAVE_VERSION,
    visited:visitedDoors(raw.visited,raw.locationId),
    ...restoreLocation((raw.locationId==='creek'||raw.locationId==='kitchen')&&!business.plots.length?'plaza':raw.locationId,raw.spawnId),
    bonds:bonds(raw.bonds),
    screen: restoredSummary ? 'DAY_SUMMARY' : 'TITLE_MENU',
    day: dayVal,
    dayOfSeason: Math.min(
      DAYS_PER_SEASON,
      Math.max(1, toSafeNumber(raw.dayOfSeason, defaults.dayOfSeason, 1))
    ),
    season,
    timePhase,
    weather,
    tomorrowWeather,
    coins: toSafeNumber(raw.coins, defaults.coins, 0, Number.MAX_SAFE_INTEGER),
    energy,
    maxEnergy,
    unlockedZones: Math.min(
      4,
      Math.max(1, Math.floor(toSafeNumber(raw.unlockedZones, 1, 1)))
    ),
    plots: mergedPlots,
    seeds,
    harvested,
    fertilizerCount: toSafeNumber(raw.fertilizerCount, defaults.fertilizerCount, 0),
    tools: mergedTools,
    waterLv3Uses: toSafeNumber(raw.waterLv3Uses, 0, 0),
    pets: {
      mochi: mergePet('mochi'),
      pangpond: mergePet('pangpond'),
      marmalade: mergePet('marmalade'),
    },
    ownedDecors:[...new Set(ownedDecors)],placements,rewards,
    placedDecors,decorSlots:legacySlots(placements),
    layoutNotice:removed?'เก็บของที่วางไม่ได้กลับคลัง '+removed+' ชิ้น':typeof raw.layoutNotice==='string'?raw.layoutNotice:undefined,
    orders: restoredOrders.length > 0 ? restoredOrders : defaults.orders,
    ordersCompletedTotal: ordersCompletedVal,
    almanac: mergedAlmanac,
    claimedMilestones: Array.isArray(raw.claimedMilestones)
      ? raw.claimedMilestones.filter((m): m is string => typeof m === 'string')
      : [],
    // This is a ratio, unlike the inventory and energy counters.
    permanentSellBonus: typeof raw.permanentSellBonus === 'number' && Number.isFinite(raw.permanentSellBonus)
      ? Math.max(0, Math.min(GAME_ECONOMY.almanacSellBonus, raw.permanentSellBonus)) : 0,
    breedFailCount: toSafeNumber(raw.breedFailCount, 0, 0),
    firstBreedRefundUsed: raw.firstBreedRefundUsed === true ||
      toSafeNumber(raw.breedFailCount, 0, 0) > 0 ||
      (Array.isArray(raw.triedPairs) && raw.triedPairs.some(pair => typeof pair === 'string')),
    triedPairs: Array.isArray(raw.triedPairs)
      ? raw.triedPairs.filter((p): p is string => typeof p === 'string')
      : [],
    business,
    market:marketFor(dayVal,raw.market as GameState['market'],mergedAlmanac),
    lesson:restoreLesson(raw.lesson,raw.tutorialStep),board:restoreBoard(raw.board,dayVal),
    activeTool:activeTool==="DECOR"?"HARVEST":activeTool,
    selectedSeedId,
    activeModal: 'NONE', // Transient UI state stripped
    ...(raw.avatar ? {avatar:normalizeAvatar(raw.avatar)} : {}),
    soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : true,
    todayStats: {
      coinsEarned: toSafeNumber(rawStats.coinsEarned, 0, 0),
      ordersCompleted: toSafeNumber(rawStats.ordersCompleted, 0, 0),
      harvestedCount: toSafeNumber(rawStats.harvestedCount, 0, 0),
    },
    lastDaySummary: restoredSummary,
    hybridDiscoveryBanner: null,
  };
  return restoreJournal(restored,raw.journal);
}

function validSlot(id: string) {
  return /^slot_[0-5]$/.test(id);
}

export function placeDecor(state: GameState, slot: string, id: string | null, replaceId?: string): GameState {
  if (!validSlot(slot)) return state;
  const slots = { ...state.decorSlots };
  if (id === null) {
    delete slots[slot];
  } else {
    if (!state.ownedDecors.includes(id) || !DECORATIONS.some(d => d.id === id)) return state;
    if (slots[slot] && slots[slot] !== id && slots[slot] !== replaceId) return state;
    for (const key of Object.keys(slots)) if (slots[key] === id) delete slots[key];
    slots[slot] = id;
  }
  const {list}=repair(undefined,slots,state.ownedDecors);
  const free=state.placements.filter(p=>!Object.values(state.decorSlots).includes(p.decorId)&&p.decorId!==id);
  return commitLayout(state,[...free,...list]);
}

export function advanceToNextDay(state: GameState): GameState {
  if (state.screen !== 'PLAYING') return state;
  const newDay = state.day + 1;
  let newDayOfSeason = state.dayOfSeason + 1;
  let newSeason = state.season;
  let seasonChanged = false;

  if (newDayOfSeason > DAYS_PER_SEASON) {
    newDayOfSeason = 1;
    const idx = SEASON_ORDER.indexOf(state.season);
    newSeason = SEASON_ORDER[(idx + 1) % SEASON_ORDER.length];
    seasonChanged = true;
  }

  const newWeather = state.tomorrowWeather;
  const nextTomorrowWeather = rollWeather(newSeason);
  const hasPond = state.placedDecors.includes('mini_pond');

  let cropsGrewCount = 0;
  let cropsMaturedCount = 0;

  const grow = (plot:PlotTile):PlotTile => {
    if (plot.zone > state.unlockedZones) return plot;

    let nextGrowth = plot.growthDays;
    let nextQuality = plot.quality;

    if (plot.cropId && plot.watered) {
      const def = CROP_MAP[plot.cropId];
      if (def) {
        const effectiveGrowDays = getEffectiveGrowDays(plot, def);
        if (plot.growthDays < effectiveGrowDays) {
          const growthBoost = plot.fertilized ? 2 : 1;
          nextGrowth = Math.min(effectiveGrowDays, plot.growthDays + growthBoost);
          cropsGrewCount++;
          if (nextGrowth >= effectiveGrowDays) {
            cropsMaturedCount++;
            const goldChance = getGoldenChance(state, plot.fertilized);
            if (Math.random() < goldChance) {
              nextQuality = 'golden';
            }
          }
        }
      }
    }

    const staysMoist =
      newWeather === 'RAINY'
        ? plot.tilled
        : plot.tilled &&
          plot.watered &&
          hasPond &&
          Math.random() < GAME_ECONOMY.miniPondMoistChance;

    return {
      ...plot,
      growthDays: nextGrowth,
      quality: nextQuality,
      watered: staysMoist,
    };
  };
  const nextPlots=state.plots.map(grow);
  const sales=settle(state.business,newDay);
  sales.business.plots=state.business.plots.map(grow);

  const petNotes: string[] = [];
  let bonusMorningCoins = 0;
  const mochiWateredPlots: number[] = [];

  // C-6: Mochi ONLY waters planted plots (never empty tilled soil), prioritizing immature crops first
  if (state.pets.mochi.owned) {
    const dryPlanted = nextPlots.filter(
      (p) => p.zone <= state.unlockedZones && p.tilled && !p.watered && Boolean(p.cropId)
    );
    const immature = dryPlanted.filter((p) => {
      const def = p.cropId ? CROP_MAP[p.cropId] : null;
      return Boolean(def && p.growthDays < getEffectiveGrowDays(p, def));
    });
    const matureDry = dryPlanted.filter((p) => !immature.includes(p));
    const orderedPool = [
      ...[...immature].sort(() => Math.random() - 0.5),
      ...[...matureDry].sort(() => Math.random() - 0.5),
    ];
    const toWater = orderedPool.slice(0, 2);
    if (toWater.length > 0) {
      toWater.forEach((p) => {
        nextPlots[p.index] = { ...nextPlots[p.index], watered: true };
        mochiWateredPlots.push(p.index);
      });
      petNotes.push(
        `น้องกระต่ายโมจิแอบช่วยรดน้ำแปลงผักให้ ${toWater.length} แปลงตั้งแต่เช้าตรู่!`
      );
    } else if (newWeather === 'RAINY') {
      petNotes.push('น้องกระต่ายโมจินั่งดูสายฝนอย่างสบายใจที่ระเบียงบ้าน');
    } else {
      petNotes.push('น้องกระต่ายโมจิเดินตรวจแปลงผักยามเช้าอย่างอารมณ์ดี');
    }
  }

  if (state.pets.pangpond.owned) {
    bonusMorningCoins += GAME_ECONOMY.pangpondMorningCoins;
    petNotes.push(
      `น้องหมาปังปอนด์เดินลาดตระเวนรอบสวนและคาบถุงเหรียญ +${GAME_ECONOMY.pangpondMorningCoins} มาฝาก!`
    );
  }

  if (state.pets.marmalade.owned) {
    petNotes.push('น้องแมวมาร์มาเลดนอนอาบแดดข้างเรือนกระจก เพิ่มโชคผักเกรดดาววันนี้!');
  }

  const discoveredIds = Object.entries(state.almanac)
    .filter(([, entry]) => entry.discovered)
    .map(([id]) => id);

  const nextOrders = seasonChanged
    ? [
        generateCustomerOrder(newSeason, discoveredIds, newDay, state.orders),
        generateCustomerOrder(newSeason, discoveredIds, newDay + 1, state.orders),
        generateCustomerOrder(newSeason, discoveredIds, newDay + 2, state.orders),
      ]
    : state.orders;

  const weatherNote =
    newWeather === 'RAINY'
      ? 'ฝนตกพรำๆ ทั่วสวน! ทุกแปลงที่พรวนดินไว้ได้รับน้ำชุ่มฉ่ำอัตโนมัติ'
      : newWeather === 'STARFALL'
      ? `ละอองดาวลูน่าโปรยปราย! โอกาสได้ผักเกรดดาวเพิ่มขึ้น +${Math.round(GAME_ECONOMY.starfallGoldenBonus * 100)}% ตลอดวัน`
      : newWeather === 'CLOUDY'
      ? 'เมฆสีนวลลอยเอื่อย อากาศเย็นสบาย เหมาะกับการเดินดูแลแปลงผัก'
      : 'แสงแดดอุ่นสีพาสเทลสาดส่องทั่วสวน ผักทุกต้นดูสดชื่นเป็นพิเศษ';

  // C-4: Helpful unlock notes when player reaches new milestones or can unlock next land/pet
  const unlockNotes: string[] = [];
  const unclaimed = getUnclaimedMilestoneCount(state);
  if (unclaimed > 0) {
    unlockNotes.push(`มีรางวัลสมุดภาพรอรับ ${unclaimed} รายการ! แวะเปิดสมุดภาพได้เลย`);
  }
  const nextCoins = state.coins + bonusMorningCoins + sales.revenue;
  const nextZone = LAND_ZONES.find((z) => z.zone === state.unlockedZones + 1);
  if (nextZone && nextCoins >= nextZone.price && state.coins < nextZone.price) {
    unlockNotes.push(`เหรียญพอปลดล็อก "${nextZone.nameTh}" แล้ว!`);
  }
  if (seasonChanged) {
    unlockNotes.push('เมล็ดผักประจำฤดูกาลใหม่พร้อมขายในร้านค้าในราคาพิเศษแล้ว!');
  }

  const nextBonds={...state.bonds};
  for(const {npc,favorite} of sales.buyers){
    const bond=nextBonds[npc];
    if(!favorite||bond.score>=100)continue;
    nextBonds[npc]={...bond,score:bond.score+1};
    sales.notes.push(residents[npc][0]+' ชอบสินค้าของคุณ · ความสัมพันธ์ +1');
  }
  const summary: DaySummaryReport = {
    completedDay: state.day,
    completedSeason: state.season,
    newDay,
    newSeason,
    seasonChanged,
    newWeather,
    nextTomorrowWeather,
    cropsMaturedCount,
    cropsGrewCount,
    coinsEarnedToday: state.todayStats.coinsEarned + bonusMorningCoins + sales.revenue,
    harvestedCountToday: state.todayStats.harvestedCount,
    ordersCompletedToday: state.todayStats.ordersCompleted,
    petNotes,
    businessNotes:sales.notes,
    weatherNote,
    mochiWateredPlots,
    unlockNotes,
  };

  return {
    ...state,
    screen: 'DAY_SUMMARY',
    day: newDay,
    market:marketFor(newDay,state.market,state.almanac),
    dayOfSeason: newDayOfSeason,
    season: newSeason,
    timePhase: 'MORNING',
    weather: newWeather,
    tomorrowWeather: nextTomorrowWeather,
    coins: nextCoins,
    business:sales.business,bonds:nextBonds,
    energy: state.maxEnergy,
    plots: nextPlots,
    pets: {
      mochi: { ...state.pets.mochi, pettedToday: false },
      pangpond: { ...state.pets.pangpond, pettedToday: false },
      marmalade: { ...state.pets.marmalade, pettedToday: false },
    },
    orders: nextOrders,
    todayStats: {
      coinsEarned: 0,
      ordersCompleted: 0,
      harvestedCount: 0,
    },
    lastDaySummary: summary,
    activeModal: 'NONE',
  };
}

export function consumeHarvestedCrop(
  harvested: Record<string, { normal: number; golden: number }>,
  cropId: string,
  count: number
): Record<string, { normal: number; golden: number }> | null {
  const entry = harvested[cropId];
  if (!entry || entry.normal + entry.golden < count) return null;

  let remaining = count;
  let normal = entry.normal;
  let golden = entry.golden;

  const useNormal = Math.min(normal, remaining);
  normal -= useNormal;
  remaining -= useNormal;

  if (remaining > 0) {
    golden -= remaining;
  }

  return {
    ...harvested,
    [cropId]: { normal, golden },
  };
}

export function getDiscoveredCount(almanac: Record<string, AlmanacEntry>): number {
  return CROPS.filter(c=>almanac[c.id]?.discovered).length;
}
export function milestoneCount(almanac:GameState['almanac'],target:number){
  return target<=originalIds.size?[...originalIds].filter(id=>almanac[id]?.discovered).length:getDiscoveredCount(almanac);
}

export function getUnclaimedMilestoneCount(state: GameState): number {
  return ALMANAC_MILESTONES.filter(
    (m) => milestoneCount(state.almanac,m.targetCount) >= m.targetCount && !state.claimedMilestones.includes(m.id)
  ).length;
}

export function consumeOrder(state: GameState, order: CustomerOrder) {
  let harvested = state.harvested;
  for (const item of order.items) {
    const remaining = consumeHarvestedCrop(harvested, item.cropId, item.count);
    if (!remaining || getTotalHarvestedOfCrop(remaining, item.cropId) < reserved(state, item.cropId)) return null;
    harvested = remaining;
  }
  return harvested;
}

export function getCompletableOrderCount(state: GameState): number {
  return state.orders.filter(order => consumeOrder(state, order)).length;
}

export const firstRefundRate = 0.5;

export function breed(state: GameState, a: string, b: string, boost = false): GameState {
  if (a === b || ![a, b].every(id => CROP_MAP[id]?.isHybrid === false && unreserved(state, id) >= 1)) return state;
  const first = consumeHarvestedCrop(state.harvested, a, 1);
  const harvested = first && consumeHarvestedCrop(first, b, 1);
  if (!harvested) return state;

  const match = findHybridRecipe(a, b);
  if (!match) {
    const key = getPairKey(a, b);
    const refund = state.firstBreedRefundUsed ? 0 :
      Math.round((CROP_MAP[a].seedPrice + CROP_MAP[b].seedPrice) * firstRefundRate);
    return {
      ...state, harvested,
      coins: state.coins + refund,
      todayStats: { ...state.todayStats, coinsEarned: state.todayStats.coinsEarned + refund },
      firstBreedRefundUsed: true,
      fertilizerCount: state.fertilizerCount + 1,
      breedFailCount: state.breedFailCount + 1,
      triedPairs: state.triedPairs.includes(key) ? state.triedPairs : [...state.triedPairs, key],
      hybridDiscoveryBanner: null,
    };
  }

  const isNew = !state.almanac[match.id]?.discovered;
  const bonusSeed = state.pets.marmalade.owned;
  const fertilizerBonus = boost && state.fertilizerCount >= 1;
  const totalSeeds = 2 + Number(bonusSeed) + Number(fertilizerBonus);
  return {
    ...state, harvested,
    fertilizerCount: state.fertilizerCount - Number(fertilizerBonus),
    breedFailCount: isNew ? 0 : state.breedFailCount,
    seeds: { ...state.seeds, [match.id]: (state.seeds[match.id] ?? 0) + totalSeeds },
    selectedSeedId: match.id,
    almanac: { ...state.almanac, [match.id]: { ...state.almanac[match.id], discovered: true } },
    hybridDiscoveryBanner: { cropId: match.id, isNew, bonusSeed, fertilizerBonus, totalSeeds },
  };
}

export interface SellAllOptions {
  trainingPair?:boolean;
  keepOneForBreeding: boolean;
  keepForOrders: boolean;
}

export interface SellAllPlan {
  totalEarned: number;
  soldCount: number;
  keptCount: number;
  nextHarvested: Record<string, { normal: number; golden: number }>;
}

/**
 * C-6: Computes exact Sell-All proceeds & remaining barn inventory,
 * optionally reserving crops needed for active orders and/or 1 piece per base crop for breeding.
 */
export function computeSellAllPlan(
  state: GameState,
  options: SellAllOptions
): SellAllPlan {
  const orderNeeds: Record<string, number> = {};
  if (options.keepForOrders) {
    state.orders.forEach((order) => {
      order.items.forEach((it) => {
        orderNeeds[it.cropId] = (orderNeeds[it.cropId] ?? 0) + it.count;
      });
    });
  }

  let totalEarned = 0;
  let soldCount = 0;
  let keptCount = 0;
  const nextHarvested: Record<string, { normal: number; golden: number }> = {};

  CROPS.forEach((crop) => {
    const stock = state.harvested[crop.id];
    if (!stock || stock.normal + stock.golden <= 0) return;

    const reserve = reserved(state,crop.id) +
      (options.trainingPair && !options.keepOneForBreeding && pair.includes(crop.id)?1:0) +
      (options.keepForOrders ? orderNeeds[crop.id] ?? 0 : 0) +
      (options.keepOneForBreeding && !crop.isHybrid ? 1 : 0);

    // Reserve normal pieces first so golden crops can still be sold for bonus coins
    const keepNormal = Math.min(stock.normal, reserve);
    const keepGolden = Math.min(stock.golden, Math.max(0, reserve - keepNormal));
    const sellNormal = stock.normal - keepNormal;
    const sellGolden = stock.golden - keepGolden;

    if (sellNormal > 0) {
      totalEarned += getSellPrice(crop, 'normal', state) * sellNormal;
      soldCount += sellNormal;
    }
    if (sellGolden > 0) {
      totalEarned += getSellPrice(crop, 'golden', state) * sellGolden;
      soldCount += sellGolden;
    }
    if (keepNormal > 0 || keepGolden > 0) {
      nextHarvested[crop.id] = { normal: keepNormal, golden: keepGolden };
      keptCount += keepNormal + keepGolden;
    }
  });

  return { totalEarned, soldCount, keptCount, nextHarvested };
}

export {
  findHybridRecipe,
  TOOL_UPGRADES,
  LAND_ZONES,
  PETS,
  DECORATIONS,
  ALMANAC_MILESTONES,
};
