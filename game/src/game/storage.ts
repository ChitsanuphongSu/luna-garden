import { CURRENT_SAVE_VERSION, LEGACY_SAVE_STORAGE_KEY, SAVE_STORAGE_KEY, migrateSave } from './engine';
import { CROP_MAP, DECORATIONS, areas } from './data';
import type { GameState } from './types';

const main = SAVE_STORAGE_KEY;
const staging = main + '-pending';
const backup = main + '-backup';
const previous = main + '-previous';
const damaged = main + '-damaged';
const keys = [main, 'luna-garden-save-v2', LEGACY_SAVE_STORAGE_KEY];
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Parsed = { status: 'ok'; state: GameState } | { status: 'future' | 'invalid' };
type Copy = { key: string; state: GameState };
export type Saves = {
  status: Parsed['status'] | 'empty' | 'blocked';
  state?: GameState;
  raw?: string;
  copies: Copy[];
};

const crop = (id: unknown) => typeof id === 'string' && Object.hasOwn(CROP_MAP, id);
const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
const record = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);

export function parseSave(raw: string): Parsed {
  try {
    const s = JSON.parse(raw);
    if (s.saveVersion > CURRENT_SAVE_VERSION) return { status: 'future' };
    if ((s.saveVersion !== undefined && ![1,2,3].includes(s.saveVersion)) ||
        !count(s.day) || !s.day || !count(s.coins) ||
        !Array.isArray(s.plots) || s.plots.length !== areas.garden.width*areas.garden.height ||
        (s.screen === 'DAY_SUMMARY' && !record(s.lastDaySummary))) throw Error();
    for (const [index, p] of s.plots.entries()) {
      if (!record(p) || p.index !== index || (p.cropId != null && !crop(p.cropId))) throw Error();
    }
    for (const stock of [s.seeds, s.harvested, s.almanac]) {
      if (stock !== undefined && (!record(stock) || !Object.keys(stock).every(crop))) throw Error();
    }
    if (s.unlockedZones !== undefined && ![1,2,3,4].includes(s.unlockedZones)) throw Error();
    if (s.orders !== undefined && !Array.isArray(s.orders)) throw Error();
    if (s.ownedDecors !== undefined) {
      if (!Array.isArray(s.ownedDecors)) throw Error();
      for (const id of s.ownedDecors) if (!DECORATIONS.some(d => d.id === id)) throw Error();
    }
    for (const order of s.orders ?? []) {
      if (!Array.isArray(order.items) || !order.items.length || !count(order.rewardCoins) ||
          !count(order.rewardFertilizer) || typeof order.id !== 'string' ||
          [order.customerName,order.customerRole,order.requestText].some(v => typeof v !== 'string') ||
          (order.rewardSeedId != null && (!crop(order.rewardSeedId) || !count(order.rewardSeedCount)))) throw Error();
      for (const item of order.items) if (!crop(item.cropId) || !count(item.count) || !item.count) throw Error();
    }
    const state=migrateSave(s);
    // Never silently overwrite a malformed workshop with an empty one.
    if(s.business!==undefined){
      const b=s.business;
      if(!record(b)||!Array.isArray(b.plots)||!Array.isArray(b.lots)||
        state.business.plots.length!==b.plots.length||state.business.lots.length!==b.lots.length||
        (b.plots.length&&s.unlockedZones!==4))throw Error();
      for(const [i,p] of b.plots.entries()){
        if(!record(p)||p.areaId!=='creek'||p.tileId!==i||p.index!==i||(p.cropId!=null&&!crop(p.cropId)))throw Error();
      }
    }
    return {status:'ok',state};
  } catch {
    return { status: 'invalid' };
  }
}

export function readSaves(store?: Store, includeCopies = true): Saves {
  try {
    const db = store ?? window.localStorage;
    const result: Saves = { status: 'empty', copies: [] };
    for (const key of [...keys, backup, previous]) {
      const raw = db.getItem(key);
      if (raw === null) continue;
      const data = parseSave(raw);
      if (result.status === 'empty' && keys.includes(key)) {
        result.status = data.status;
        result.raw = raw;
        if (data.status === 'ok') result.state = data.state;
        if (!includeCopies || data.status === 'future') return result;
      } else if (data.status === 'ok') {
        result.copies.push({ key, state: data.state });
      }
    }
    if (result.status === 'empty' && result.copies.length) result.status = 'invalid';
    return result;
  } catch {
    return { status: 'blocked', copies: [] };
  }
}

export function serialize(state: GameState) {
  const summary = state.screen === 'DAY_SUMMARY' && state.lastDaySummary;
  return JSON.stringify({ ...state, saveVersion: CURRENT_SAVE_VERSION,
    screen: summary ? 'DAY_SUMMARY' : 'TITLE_MENU', lastDaySummary: summary || null,
    activeModal: 'NONE', hybridDiscoveryBanner: null });
}

export function saveGame(state: GameState, replace = false, store?: Store): string | null {
  try {
    const db = store ?? window.localStorage;
    const current = readSaves(db, false);
    if (current.status === 'future') return 'พบเซฟรุ่นใหม่กว่า';
    if (current.status === 'blocked') return 'เข้าถึงพื้นที่จัดเก็บไม่ได้';
    if (current.status === 'invalid' && !replace) return 'โปรดกู้เซฟก่อน';
    const raw = serialize(state);
    if (current.raw === raw) return null;
    const checkedWrite = (key: string, value: string) => {
      db.setItem(key, value);
      if (db.getItem(key) !== value) throw Error();
    };
    try {
      checkedWrite(staging, raw);
      if (parseSave(raw).status !== 'ok') return 'ข้อมูลสวนไม่สมบูรณ์';
      if (current.raw !== undefined) {
        checkedWrite(current.status === 'invalid' ? damaged : replace ? backup : previous, current.raw);
      }
      db.setItem(main, raw);
      return null;
    } finally {
      try { db.removeItem(staging); } catch { /* The main slot is authoritative. */ }
    }
  } catch (error) {
    return error instanceof Error && error.name === 'QuotaExceededError'
      ? 'พื้นที่จัดเก็บเต็ม' : 'เขียนข้อมูลในเบราว์เซอร์ไม่ได้';
  }
}

export function downloadSave(raw: string, name = 'luna-garden') {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  link.download = name + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
