import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { CloudSync, firebaseConfig, type CloudSave, type SyncView } from './cloud';
import { createNewGameState } from './engine';
import { serialize } from './storage';

const raw = (coins: number) => serialize({...createNewGameState(), coins});
const remote = (coins: number): CloudSave => ({
  saveVersion: 3, raw: raw(coins), day: 1, coins, farmerName: 'ชาวสวน', deviceId: 'other', updatedAt: 123456,
});

function setup(local?: string, cloud: CloudSave | null = null) {
  const db = {local, cloud, reads: 0, writes: 0, fail: false, view: {message: ''} as SyncView};
  const sync = new CloudSync({
    async read() { db.reads++; return db.cloud; },
    async write(save, expected) {
      if (db.fail) throw Error();
      if ((db.cloud?.raw ?? null) !== expected) return false;
      db.writes++;
      db.cloud = save;
      return true;
    },
  }, 'here', () => db.local, state => {
    db.local = serialize(state);
    return null;
  }, view => db.view = view, 10);
  return {db, sync};
}

test('missing or partial config stays in guest mode', () => {
  assert.equal(firebaseConfig({}), undefined);
  assert.equal(firebaseConfig({VITE_FIREBASE_API_KEY: 'test'}), undefined);
  assert.ok(firebaseConfig({VITE_FIREBASE_API_KEY: 'test', VITE_FIREBASE_AUTH_DOMAIN: 'test',
    VITE_FIREBASE_PROJECT_ID: 'test', VITE_FIREBASE_APP_ID: 'test'}));
});

test('empty slots do not create a phantom garden', async () => {
  const {db, sync} = setup();
  await sync.sync();
  assert.equal(db.writes, 0);
  assert.equal(db.local, undefined);
});

test('first upload carries v3 metadata and skips repeated sync', async () => {
  const {db, sync} = setup(raw(45));
  await sync.sync();
  await sync.sync();
  assert.equal(db.reads, 1);
  assert.equal(db.writes, 1);
  assert.equal(db.cloud?.raw, db.local);
  assert.equal(db.cloud?.coins, 45);
  assert.equal(db.cloud?.saveVersion, 3);
  assert.equal(db.cloud?.deviceId, 'here');
});

test('empty local receives parsed cloud save without echo', async () => {
  const {db, sync} = setup(undefined, remote(300));
  await sync.sync();
  await sync.sync();
  assert.equal(JSON.parse(db.local!).coins, 300);
  assert.equal(db.writes, 0);
});

for (const choice of ['cloud', 'local'] as const) {
  test('conflict blocks autosync until player chooses ' + choice, async () => {
    const {db, sync} = setup(raw(20), remote(400));
    await sync.sync();
    await sync.changed(true);
    assert.equal(db.view.conflict?.local, db.local);
    assert.equal(db.view.conflict?.remote.raw, db.cloud?.raw);
    assert.equal(db.writes, 0);
    await sync.choose(choice);
    assert.equal(db.view.conflict, undefined);
    assert.equal(db.cloud?.coins, choice === 'cloud' ? 400 : 20);
    assert.equal(JSON.parse(db.local!).coins, db.cloud?.coins);
    assert.equal(db.writes, choice === 'cloud' ? 0 : 1);
  });
}

for (const [name, invalid] of Object.entries({damaged: '{', future: JSON.stringify({...createNewGameState(), saveVersion: 4})})) {
  test('reject ' + name + ' cloud payload even with v3 metadata', async () => {
    const {db, sync} = setup(undefined, {...remote(1), raw: invalid});
    await sync.sync();
    assert.equal(db.local, undefined);
    assert.equal(db.writes, 0);
    assert.match(db.view.message, /ไม่รองรับ/);
  });
}

test('debounce coalesces edits and ignores identical saves', async () => {
  const {db, sync} = setup(raw(10));
  await sync.sync();
  for (const coins of [11, 12, 13]) {
    db.local = raw(coins);
    sync.changed();
  }
  assert.equal(db.writes, 1);
  await wait(35);
  sync.changed();
  await wait(20);
  assert.equal(db.writes, 2);
  assert.equal(db.cloud?.coins, 13);
});

test('offline during write queues newest save on reconnect', async () => {
  const {db, sync} = setup(raw(10));
  db.fail = true;
  const writing = sync.sync();
  await Promise.resolve();
  sync.network(false);
  await writing;
  db.local = raw(23);
  sync.changed();
  assert.match(db.view.message, /เมื่อออนไลน์/);
  db.fail = false;
  await sync.network(true);
  assert.equal(db.cloud?.coins, 23);
  assert.equal(db.writes, 1);
});

test('concurrent update on another device reopens conflict', async () => {
  const {db, sync} = setup(raw(10));
  await sync.sync();
  db.local = raw(11);
  db.cloud = remote(12);
  await sync.changed(true);
  assert.equal(db.writes, 1);
  assert.equal(db.view.conflict?.remote.coins, 12);
});

test('late read after logout cannot restore or upload', async () => {
  const {db, sync} = setup(undefined, remote(18));
  const reading = sync.sync();
  sync.dispose();
  await reading;
  assert.equal(db.local, undefined);
  assert.equal(db.writes, 0);
});

test('a transient Firestore outage retries even without a browser online event', async () => {
  let reads = 0;
  const save = remote(70);
  const sync = new CloudSync({
    async read() {
      if (++reads === 1) throw {code: 'unavailable'};
      return save;
    },
    async write() { throw Error('unexpected write'); },
  }, 'here', () => save.raw, () => null, () => {}, 10);
  await sync.sync();
  await wait(35);
  sync.dispose();
  assert.equal(reads, 2);
});

test('a damaged local slot cannot be mistaken for an empty garden', async () => {
  const {db, sync} = setup('{broken', remote(1));
  await sync.sync();
  assert.equal(db.local, '{broken');
  assert.equal(db.writes, 0);
  assert.match(db.view.message, /กู้เซฟ/);
});
