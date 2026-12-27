import { restoreBusiness } from './business';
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
  damagedRaw?: string;
  mainRaw?: string;
};

const crop = (id: unknown) => typeof id === 'string' && Object.hasOwn(CROP_MAP, id);
const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
const record = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);

function validateSave(s: any) {
  if ((s.saveVersion !== undefined && ![1,2,3].includes(s.saveVersion)) ||
      !count(s.day) || !s.day || !count(s.coins) ||
      !Array.isArray(s.plots) || s.plots.length !== areas.garden.width*areas.garden.height ||
      (s.screen === 'DAY_SUMMARY' && !record(s.lastDaySummary))) throw Error();
  for (const [index, p] of s.plots.entries()) {
    if (!record(p) || p.index !== index || (p.cropId != null && !crop(p.cropId))) throw Error();
  }
  for (const stock of [s.seeds, s.harvested, s.almanac]) {
    if (stock === undefined) continue;
    if (!record(stock)) throw Error();
    for (const id of Object.keys(stock)) if (!crop(id)) delete stock[id];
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
  // Never silently overwrite a malformed workshop with an empty one.
  if(s.business!==undefined){
    const b=s.business;
    const business = restoreBusiness(b, s.day, plots => plots);
    if(!record(b)||!Array.isArray(b.plots)||!Array.isArray(b.lots)||
      business.plots.length!==b.plots.length||business.lots.length!==b.lots.length||
      (b.plots.length&&s.unlockedZones!==4))throw Error();
    for(const [i,p] of b.plots.entries()){
      if(!record(p)||p.areaId!=='creek'||p.tileId!==i||p.index!==i||(p.cropId!=null&&!crop(p.cropId)))throw Error();
    }
  }
}

export function parseSave(raw: string): Parsed {
  try {
    const s = JSON.parse(raw);
    if (s.saveVersion > CURRENT_SAVE_VERSION) return { status: 'future' };
    validateSave(s);
    const state = migrateSave(s);
    return {status:'ok',state};
  } catch {
    return { status: 'invalid' };
  }
}

export function readSaves(store?: Store, includeCopies = true): Saves {
  try {
    const db = store ?? window.localStorage;
    const result: Saves = { status: 'empty', copies: [] };
    if (includeCopies) result.damagedRaw = db.getItem(damaged) ?? undefined;
    for (const key of [...keys, backup, previous]) {
      const raw = db.getItem(key);
      if (raw === null) continue;
      const data = parseSave(raw);
      if (key === main) {
        result.mainRaw = raw;
        if (data.status === 'ok') verified.set(db, {raw, day: data.state.day});
      }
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

// A different main slot must pass recovery/version checks before we overwrite it.
const verified = new WeakMap<Store, {raw: string; day: number}>();
const conflictMessage = 'เซฟเปลี่ยนจากแท็บอื่น หยุดบันทึกเพื่อป้องกันการเขียนทับ โปรดส่งออกก่อนโหลดใหม่';
const blockedMessage = 'เข้าถึงพื้นที่จัดเก็บไม่ได้';
const writeMessage = 'เขียนข้อมูลในเบราว์เซอร์ไม่ได้';
const quotaMessage = 'พื้นที่จัดเก็บเต็ม';

// Each session owns its last observed main value, independent of other readers.
type SaveCursor = {raw: string | null};
export function saveGame(state: GameState, replace = false, store?: Store, cursor?: SaveCursor): string | null {
  try {
    const db = store ?? window.localStorage;
    const raw = serialize(state);
    const disk = db.getItem(main);
    if (cursor && disk !== cursor.raw) return conflictMessage;
    const cached = verified.get(db);
    const current = cached && cached.raw === disk
      ? { status: 'ok', raw: disk, day: cached.day }
      : readSaves(db, false);
    if (current.status === 'future') return 'พบเซฟรุ่นใหม่กว่า';
    if (current.status === 'blocked') return blockedMessage;
    if (current.status === 'invalid' && !replace) return 'โปรดกู้เซฟก่อน';
    if (current.raw === raw && disk === raw) {
      verified.set(db, {raw, day: state.day});
      return null;
    }
    const checkedWrite = (key: string, value: string) => {
      db.setItem(key, value);
      if (db.getItem(key) !== value) throw Error();
    };
    try {
      checkedWrite(staging, raw);
      try { validateSave(JSON.parse(raw)); } catch { return 'ข้อมูลสวนไม่สมบูรณ์'; }
      if (current.raw !== undefined) {
        if (current.status === 'invalid') checkedWrite(damaged, current.raw);
        else if (replace) checkedWrite(backup, current.raw);
        else {
          const priorDay = 'day' in current ? current.day : current.state?.day;
          // Keep the last save before sleep throughout the next garden day.
          if (priorDay !== state.day || db.getItem(previous) === null) checkedWrite(previous, current.raw);
        }
      }
      if (cursor && db.getItem(main) !== cursor.raw) return conflictMessage;
      checkedWrite(main, raw);
      if (cursor) cursor.raw = raw;
      verified.set(db, {raw, day: state.day});
      return null;
    } finally {
      try { db.removeItem(staging); } catch { /* The main slot is authoritative. */ }
    }
  } catch (error) {
    if (error instanceof Error && ['SecurityError', 'NotAllowedError'].includes(error.name)) return blockedMessage;
    return error instanceof Error && error.name === 'QuotaExceededError'
      ? quotaMessage : writeMessage;
  }
}

export function downloadSave(raw: string, name = 'luna-garden') {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  link.download = name + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function requestPersistence() {
  try { await navigator.storage?.persist?.(); }
  catch { /* Storage persistence is optional in private browsing. */ }
}

export class SaveSession {
  library: Saves;
  latest?: GameState;
  private readonly cursor: SaveCursor;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(private store?: Store) {
    if (!store && typeof navigator !== 'undefined') void requestPersistence();
    this.library = readSaves(store);
    this.cursor = {raw: this.library.mainRaw ?? null};
  }

  get temporary() {
    return this.library.status === 'blocked';
  }

  exportRaw() {
    return this.latest ? serialize(this.latest) : this.library.raw;
  }

  reset() {
    this.cancel();
    this.latest = undefined;
    // Start at the title without loading the failing state. Replacement still backs it up.
    if (this.temporary) {
      this.library = {status:'blocked', copies:[]};
      return;
    }
    const saved = readSaves(this.store);
    this.cursor.raw = saved.mainRaw ?? null;
    this.library = saved.state ? {
      ...saved, state: undefined, copies: [{key:'recovery', state:saved.state}, ...saved.copies],
    } : saved;
  }

  save(next: GameState, replace = false) {
    const error = this.temporary ? null : saveGame(next, replace, this.store, this.cursor);
    const unavailable = this.library.status === 'empty' && (error === quotaMessage || error === writeMessage);
    if (this.temporary || error === blockedMessage || unavailable) {
      this.library = { status: 'blocked', state: next, raw: serialize(next), copies: [] };
    } else if (error) {
      if (next === this.latest) this.cancel();
      return error;
    }
    this.cancel();
    this.latest = next;
    return null;
  }

  reloadLibrary() {
    if (!this.temporary) this.library = readSaves(this.store);
    return this.library;
  }

  private cancel() {
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  schedule(next: GameState, flush: () => void) {
    this.cancel();
    this.latest = next;
    this.timer = setTimeout(flush, 300);
  }

  listen(
    flush: () => void,
    page: EventTarget = window,
    doc: EventTarget & Pick<Document, 'visibilityState'> = document,
    warn?: (message: string) => void,
  ) {
    const pending = () => {
      if (this.timer !== undefined) flush();
    };
    const visibility = () => {
      if (doc.visibilityState === 'hidden') pending();
    };
    const changed = (event: Event) => {
      const {key, newValue, storageArea} = event as StorageEvent;
      if (this.temporary || (key !== main && key !== null)) return;
      if (storageArea && storageArea !== (this.store ?? window.localStorage)) return;
      if (newValue === this.cursor.raw) return;
      this.cancel();
      warn?.(conflictMessage);
    };
    // Detect peers before either tab writes. No save contents are broadcast.
    let channel: BroadcastChannel | undefined;
    if (warn && !this.temporary && typeof window !== 'undefined' && window.BroadcastChannel) {
      try {
        channel = new BroadcastChannel(main + '-tabs');
        channel.onmessage = ({data}) => {
          if (data === 'hello') channel?.postMessage('present');
          if (data === 'hello' || data === 'present') warn('เปิดสวนหลายแท็บ ควรเล่นเพียงแท็บเดียวเพื่อป้องกันเซฟทับกัน');
        };
        channel.postMessage('hello');
      } catch { /* Storage events still detect actual changes. */ }
    }
    page.addEventListener('storage', changed);
    page.addEventListener('pagehide', pending);
    doc.addEventListener('visibilitychange', visibility);
    return () => {
      channel?.close();
      page.removeEventListener('storage', changed);
      page.removeEventListener('pagehide', pending);
      doc.removeEventListener('visibilitychange', visibility);
      this.cancel();
    };
  }
}
