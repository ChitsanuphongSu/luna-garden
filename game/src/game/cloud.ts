import { parseSave, serialize } from './storage';
import type { GameState } from './types';

export function firebaseConfig(env: Record<string, string | undefined>) {
  const config = {
    apiKey: env.VITE_FIREBASE_API_KEY?.trim(),
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
    projectId: env.VITE_FIREBASE_PROJECT_ID?.trim(),
    appId: env.VITE_FIREBASE_APP_ID?.trim(),
  };
  return Object.values(config).every(Boolean) ? config : undefined;
}

export type CloudSave = {
  saveVersion: 3;
  raw: string;
  day: number;
  coins: number;
  farmerName: string;
  updatedAt: number;
  deviceId: string;
};

export interface Adapter {
  read(): Promise<CloudSave | null>;
  // A concurrent edit must be presented to the player before replacing it.
  write(save: CloudSave, expected: string | null): Promise<boolean>;
}

export type SyncView = {
  message: string;
  conflict?: { local: string; remote: CloudSave };
};

const waiting = 'รอซิงก์เมื่อออนไลน์';
const pending = 'รอซิงก์';
const synced = (time: number) => 'ซิงก์แล้วเมื่อ ' + new Date(time).toLocaleString('th-TH');

export class CloudSync {
  // The parsed local copy can be normalized during migration.
  private confirmed?: string;
  private time = 0;
  private baseline?: string | null;
  private lastLocal?: string;
  private conflict?: SyncView['conflict'];
  private timer?: ReturnType<typeof setTimeout>;
  private busy = false;
  private again = false;
  private stopped = false;
  private online = true;

  constructor(
    private adapter: Adapter,
    private deviceId: string,
    private local: () => string | undefined,
    private replace: (state: GameState) => string | null,
    private render: (view: SyncView) => void,
    private delay = 25000,
  ) {}

  private show(message: string) {
    if (!this.stopped) this.render({message, conflict: this.conflict});
  }

  dispose() {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  network(online: boolean) {
    this.online = online;
    if (!online) this.show(waiting);
    else return this.sync();
  }

  changed(immediate = false) {
    if (this.stopped) return;
    if (this.conflict) {
      const local = this.local();
      if (local) this.conflict = {...this.conflict, local};
      this.show('เลือกเซฟที่จะใช้');
      return;
    }
    if (immediate) return this.sync();
    const raw = this.local();
    if (raw === this.lastLocal) return;
    this.lastLocal = raw;
    clearTimeout(this.timer);
    if (!this.online) return this.show(waiting);
    if (!this.busy && raw && raw === this.confirmed) return this.show(synced(this.time));
    this.show(pending);
    this.timer = setTimeout(() => void this.sync(), this.delay);
  }

  choose(side: 'local' | 'cloud') {
    const pair = this.conflict;
    if (!pair || this.stopped) return;
    if (this.local() !== pair.local) return this.changed();
    this.conflict = undefined;
    if (side === 'cloud') return this.load(pair.remote);
    this.baseline = pair.remote.raw;
    return this.sync();
  }

  private load(remote: CloudSave) {
    const parsed = parseSave(remote.raw);
    if (parsed.status !== 'ok') return this.show('อ่านเซฟคลาวด์ไม่ได้');
    const error = this.replace(parsed.state);
    if (error) return this.show(error);
    this.baseline = remote.raw;
    this.lastLocal = this.confirmed = this.local();
    this.time = remote.updatedAt;
    this.show(synced(remote.updatedAt));
  }

  async sync() {
    if (this.stopped || this.conflict) return;
    clearTimeout(this.timer);
    if (!this.online) return this.show(waiting);
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    this.show('กำลังซิงก์…');
    try {
      const remote = this.baseline === undefined ? await this.adapter.read() : undefined;
      if (this.stopped || !this.online) return;
      const raw = this.local();
      this.lastLocal = raw;
      const local = raw === undefined ? undefined : parseSave(raw);
      if (local && local.status !== 'ok')
        return this.show('โปรดกู้เซฟในเครื่องก่อนซิงก์');
      if (remote) {
        const parsed = typeof remote.raw === 'string' && parseSave(remote.raw);
        if (remote.saveVersion !== 3 || !parsed || parsed.status !== 'ok' ||
            !Number.isSafeInteger(remote.updatedAt))
          return this.show('เซฟคลาวด์เสียหายหรือเป็นรุ่นที่ไม่รองรับ');
        if (!raw) return this.load(remote);
        if (remote.raw !== raw && serialize(parsed.state) !== raw) {
          this.conflict = {local: raw, remote};
          return this.show('เลือกเซฟที่จะใช้');
        }
        this.baseline = remote.raw;
        this.confirmed = raw;
        this.time = remote.updatedAt;
      } else if (remote === null) this.baseline = null;
      if (!raw || !local) return this.show('รอเริ่มสวนใหม่');
      if (raw === this.confirmed) return this.show(synced(this.time));
      const {day, coins, avatar} = local.state;
      const save: CloudSave = {saveVersion: 3, day, coins, farmerName: avatar?.name || 'ชาวสวน',
        raw, deviceId: this.deviceId, updatedAt: Date.now()};
      const accepted = await this.adapter.write(save, this.baseline ?? null);
      if (this.stopped) return;
      if (!accepted) {
        this.baseline = this.confirmed = undefined;
        this.again = true;
        return;
      }
      this.baseline = this.confirmed = raw;
      this.time = save.updatedAt;
      this.show(this.local() === raw ? synced(this.time) : pending);
    } catch (error) {
      if ((error as {code?: string})?.code === 'unavailable' && this.online && !this.stopped) {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => void this.sync(), this.delay);
        return this.show(waiting);
      }
      this.show(this.online ? 'รอซิงก์ · เชื่อมต่อไม่ได้ ลองซิงก์อีกครั้ง' : waiting);
    } finally {
      this.busy = false;
      if (!this.online) this.show(waiting);
      if (this.again) { this.again = false; void this.sync(); }
    }
  }
}
