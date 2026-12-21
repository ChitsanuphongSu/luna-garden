import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CROP_MAP,
  CROPS,
  DAYS_PER_SEASON,
  GAME_ECONOMY,
  HYBRID_CROPS,
} from './data';
import {
  CURRENT_SAVE_VERSION,
  advanceToNextDay,
  computeSellAllPlan,
  consumeHarvestedCrop,
  createNewGameState,
  findHybridRecipe,
  getAffectedIndices,
  getEffectiveGrowDays,
  getSeedPrice,
  getSellPrice,
  migrateSave,
} from './engine';

function withFixedRandom<T>(value: number, fn: () => T): T {
  const orig = Math.random;
  Math.random = () => value;
  try {
    return fn();
  } finally {
    Math.random = orig;
  }
}

describe('getEffectiveGrowDays', () => {
  it('returns base growDays when planted in-season (seasonPenalty = 0)', () => {
    const radish = CROP_MAP.radish;
    const pumpkin = CROP_MAP.pumpkin;
    assert.equal(getEffectiveGrowDays({ seasonPenalty: 0 }, radish), radish.growDays);
    assert.equal(getEffectiveGrowDays({ seasonPenalty: 0 }, pumpkin), pumpkin.growDays);
  });

  it('adds +1 day when planted off-season (seasonPenalty = 1)', () => {
    const corn = CROP_MAP.corn;
    assert.equal(getEffectiveGrowDays({ seasonPenalty: 1 }, corn), corn.growDays + 1);
  });
});

describe('findHybridRecipe', () => {
  it('matches all 12 hybrid recipes in both (A, B) and (B, A) order', () => {
    assert.equal(HYBRID_CROPS.length, 12);
    for (const hybrid of HYBRID_CROPS) {
      assert.ok(hybrid.parents, `${hybrid.id} should define parents`);
      const [p1, p2] = hybrid.parents;
      assert.equal(findHybridRecipe(p1, p2)?.id, hybrid.id);
      assert.equal(findHybridRecipe(p2, p1)?.id, hybrid.id);
    }
  });

  it('returns null for non-matching pairs or identical crops', () => {
    assert.equal(findHybridRecipe('radish', 'radish'), null);
    assert.equal(findHybridRecipe('corn', 'corn'), null);
    assert.equal(findHybridRecipe('tomato', 'pumpkin'), null);
  });
});

describe('getSellPrice', () => {
  it('returns base sellPrice off-season without buffs and adds +10% in-season', () => {
    const state = createNewGameState();
    state.season = 'WINTER'; // carrot is SPRING/SUMMER -> off-season in WINTER
    const carrot = CROP_MAP.carrot;
    assert.equal(getSellPrice(carrot, 'normal', state), carrot.sellPrice);

    state.season = 'SPRING';
    assert.equal(
      getSellPrice(carrot, 'normal', state),
      Math.round(carrot.sellPrice * (1 + GAME_ECONOMY.inSeasonSellBonus))
    );
  });

  it('applies golden multiplier and stacks basket, pet, decor, and almanac bonuses up to cap', () => {
    const state = createNewGameState();
    state.season = 'SPRING';
    state.tools.basket = 2;
    const radish = CROP_MAP.radish;
    const expectedLv2 = Math.round(
      radish.sellPrice * (1 + GAME_ECONOMY.basketLv2SellBonus + GAME_ECONOMY.inSeasonSellBonus)
    );
    assert.equal(getSellPrice(radish, 'normal', state), expectedLv2);

    // Max stacked buffs + golden quality must stay capped at GAME_ECONOMY.maxSellMultiplier (x2.2)
    state.tools.basket = 3;
    state.placedDecors = ['rose_arch'];
    state.pets.pangpond.owned = true;
    state.permanentSellBonus = GAME_ECONOMY.almanacSellBonus;

    for (const crop of CROPS) {
      state.season = crop.seasons[0];
      const maxPrice = getSellPrice(crop, 'golden', state);
      const capPrice = Math.round(crop.sellPrice * GAME_ECONOMY.maxSellMultiplier);
      assert.ok(
        maxPrice <= capPrice,
        `${crop.id} sell price ${maxPrice} exceeded cap ${capPrice}`
      );
    }
  });
});

describe('advanceToNextDay', () => {
  it('grows watered crops by +1 (or +2 with fertilizer) and leaves unwatered crops unchanged', () => {
    const state = createNewGameState();
    state.tomorrowWeather = 'SUNNY';
    state.pets.mochi.owned = false; // isolate crop growth from Mochi auto-watering

    // Plot 0: watered tomato (0/4) -> should become 1/4
    state.plots[0] = {
      ...state.plots[0],
      tilled: true,
      watered: true,
      fertilized: false,
      cropId: 'tomato',
      growthDays: 0,
      seasonPenalty: 0,
      quality: 'normal',
    };
    // Plot 1: watered + fertilized tomato (0/4) -> should become 2/4
    state.plots[1] = {
      ...state.plots[1],
      tilled: true,
      watered: true,
      fertilized: true,
      cropId: 'tomato',
      growthDays: 0,
      seasonPenalty: 0,
      quality: 'normal',
    };
    // Plot 2: unwatered tomato (1/4) -> should stay 1/4
    state.plots[2] = {
      ...state.plots[2],
      tilled: true,
      watered: false,
      fertilized: false,
      cropId: 'tomato',
      growthDays: 1,
      seasonPenalty: 0,
      quality: 'normal',
    };

    const next = withFixedRandom(0.99, () => advanceToNextDay(state));
    assert.equal(next.day, 2);
    assert.equal(next.dayOfSeason, 2);
    assert.equal(next.screen, 'DAY_SUMMARY');
    assert.equal(next.energy, next.maxEnergy);
    assert.equal(next.plots[0].growthDays, 1);
    assert.equal(next.plots[1].growthDays, 2);
    assert.equal(next.plots[2].growthDays, 1);
    assert.equal(next.lastDaySummary?.cropsGrewCount, 2);
  });

  it('auto-waters all tilled plots on rainy mornings and transitions seasons after Day 7', () => {
    const state = createNewGameState();
    state.day = DAYS_PER_SEASON;
    state.dayOfSeason = DAYS_PER_SEASON;
    state.season = 'SPRING';
    state.tomorrowWeather = 'RAINY';
    state.plots[0] = { ...state.plots[0], tilled: true, watered: false };

    const next = withFixedRandom(0.5, () => advanceToNextDay(state));
    assert.equal(next.season, 'SUMMER');
    assert.equal(next.dayOfSeason, 1);
    assert.equal(next.weather, 'RAINY');
    assert.equal(next.plots[0].watered, true);
    assert.equal(next.lastDaySummary?.seasonChanged, true);
  });

  it('awards Pangpond morning coins and has Mochi water only planted immature plots', () => {
    const state = createNewGameState();
    state.tomorrowWeather = 'SUNNY';
    state.pets.mochi.owned = true;
    state.pets.pangpond.owned = true;
    const startCoins = state.coins;

    // Empty tilled plot should NOT be watered by Mochi when an immature planted plot exists
    state.plots[0] = { ...state.plots[0], tilled: true, watered: false, cropId: null };
    // Starter plot 7 has immature carrot (1/3)
    const next = withFixedRandom(0.9, () => advanceToNextDay(state));

    assert.equal(next.coins, startCoins + GAME_ECONOMY.pangpondMorningCoins);
    assert.ok(next.lastDaySummary?.mochiWateredPlots.includes(7));
    assert.equal(next.plots[0].watered, false);
  });
});

describe('migrateSave', () => {
  it('migrates legacy v1 placedDecors into decorSlots and clamps oversized growthDays', () => {
    const base = createNewGameState();
    const legacy = {
      ...base,
      saveVersion: undefined,
      day: 5,
      coins: 450,
      ownedDecors: ['white_fence', 'rose_arch'],
      placedDecors: ['white_fence', 'rose_arch'],
      decorSlots: undefined,
      tutorialStep: undefined,
      plots: base.plots.map((p, idx) =>
        idx === 0
          ? { ...p, tilled: true, cropId: 'radish', growthDays: 99, seasonPenalty: 0 }
          : idx === 1
          ? { ...p, tilled: true, cropId: 'corn', growthDays: 12, seasonPenalty: 1 }
          : p
      ),
    };

    const migrated = migrateSave(legacy);
    assert.equal(migrated.saveVersion, CURRENT_SAVE_VERSION);
    assert.equal(migrated.day, 5);
    assert.equal(migrated.coins, 450);
    assert.equal(migrated.decorSlots['slot_0'], 'white_fence');
    assert.equal(migrated.decorSlots['slot_4'], 'rose_arch');
    assert.deepEqual(migrated.placedDecors.sort(), ['rose_arch', 'white_fence']);
    assert.equal(migrated.plots[0].growthDays, CROP_MAP.radish.growDays);
    assert.equal(migrated.plots[1].growthDays, CROP_MAP.corn.growDays + 1);
    assert.equal(migrated.tutorialStep, null); // Day 5 veteran skips tutorial
    assert.equal(migrated.activeModal, 'NONE'); // Transient modal stripped
  });

  it('falls back safely to a fresh game state when given corrupt or non-object data', () => {
    const fallback = migrateSave(null);
    assert.equal(fallback.day, 1);
    assert.equal(fallback.coins, GAME_ECONOMY.startingCoins);
    assert.equal(fallback.plots.length, 24);
  });
});

describe('pricing, AoE, and inventory helpers', () => {
  it('computes off-season seed markup (x1.35 ceil) and 5-pack discount (5%)', () => {
    const tomato = CROP_MAP.tomato; // SUMMER crop
    assert.equal(getSeedPrice(tomato, 'SUMMER', 1), tomato.seedPrice);
    const offUnit = Math.ceil(tomato.seedPrice * GAME_ECONOMY.offSeasonSeedMultiplier);
    assert.equal(getSeedPrice(tomato, 'WINTER', 1), offUnit);
    assert.equal(
      getSeedPrice(tomato, 'SUMMER', 5),
      Math.round(tomato.seedPrice * 5 * (1 - GAME_ECONOMY.seedFivePackDiscount))
    );
  });

  it('restricts AoE indices to unlocked zones and preserves breeding/order reserves on sell-all', () => {
    const state = createNewGameState();
    state.unlockedZones = 1; // 3x3 top-left (cols 0..2, rows 0..2)
    // Center of 3x3 is index 7 (row 1, col 1)
    assert.equal(getAffectedIndices(7, 1, state.plots, 1).length, 1);
    assert.equal(getAffectedIndices(7, 2, state.plots, 1).length, 3);
    assert.equal(getAffectedIndices(7, 3, state.plots, 1).length, 9);

    state.harvested = { radish: { normal: 3, golden: 1 } };
    state.orders = [];
    const consumed = consumeHarvestedCrop(state.harvested, 'radish', 2);
    assert.deepEqual(consumed?.radish, { normal: 1, golden: 1 });

    const plan = computeSellAllPlan(state, {
      keepOneForBreeding: true,
      keepForOrders: false,
    });
    assert.equal(plan.keptCount, 1);
    assert.equal(plan.soldCount, 3);
    assert.deepEqual(plan.nextHarvested.radish, { normal: 1, golden: 0 });
  });
});
