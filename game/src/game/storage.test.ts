import {nameInfo,normalizeAvatar,starter,randomAvatar,starterFor,wardrobe,keys} from './avatar';
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { advanceToNextDay, createNewGameState, placeDecor, SAVE_STORAGE_KEY as main, LEGACY_SAVE_STORAGE_KEY as legacy } from './engine';
import { SaveSession, parseSave, readSaves, saveGame, serialize } from './storage';
import { refresh, welcomeBack } from './rewards';
import { summarizeDays } from '../../scripts/progress';

class Memory {
  data = new Map<string, string>();
  fail = '';
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) {
    if (key === this.fail) throw new DOMException('full','QuotaExceededError');
    this.data.set(key, value);
  }
  removeItem(key: string) { this.data.delete(key); }
}

const v2 = 'luna-garden-save-v2';
function fixture(version: number, sleep = false) {
  const game = createNewGameState();
  game.coins = 845;
  game.unlockedZones = 3;
  game.day = 6;
  game.claimedMilestones = ['m_4'];
  game.almanac.carrot.discovered = true;
  game.harvested.carrot = { golden: 2, normal: 3 };
  game.ownedDecors = ['rose_arch'];
  game.placedDecors = ['rose_arch'];
  game.decorSlots = { slot_4: 'rose_arch' };
  return JSON.stringify({ ...(sleep ? advanceToNextDay({ ...game, screen: 'PLAYING' }) : game),
    avatar: undefined, locationId: undefined, spawnId: undefined,
    saveVersion: version, decorSlots: version === 1 ? undefined : game.decorSlots });
}

it('separates empty, blocked, malformed and unsupported saves', () => {
  const db = new Memory();
  assert.equal(readSaves(db).status,'empty');
  db.setItem(v2, fixture(2));
  db.setItem(main, '{"saveVersion":4}');
  assert.equal(readSaves(db).status,'future');
  assert.ok(saveGame(createNewGameState(), true, db));
  assert.equal(db.getItem(main),'{"saveVersion":4}');
  db.getItem = () => { throw Error(); };
  assert.equal(readSaves(db).status,'blocked');
  for (const raw of ['{','{}','null','{"plots":[]}']) assert.equal(parseSave(raw).status,'invalid');
});

it('requires approval before recovering v1 behind corrupt v2', () => {
  const db = new Memory();
  db.setItem(v2,'{');
  db.setItem(legacy,fixture(1));
  const result = readSaves(db);
  assert.equal(result.status,'invalid');
  assert.equal(result.state,undefined);
  const garden = result.copies[0].state;
  assert.ok(saveGame(garden,false,db));
  assert.equal(db.getItem(main),null);
  assert.equal(saveGame(garden,true,db),null);
  assert.equal(db.getItem(v2),'{');
  assert.equal(readSaves(db).state?.decorSlots.slot_4,'rose_arch');
});

for (const sleep of [false,true]) it('restores v2 and survives repeat reload, summary=' + sleep, () => {
  const db = new Memory();
  db.setItem(v2,fixture(2,sleep));
  const old = readSaves(db).state!;
  assert.equal(old.saveVersion,3);
  assert.equal(old.screen,sleep ? 'DAY_SUMMARY' : 'TITLE_MENU');
  assert.equal(old.unlockedZones,3);
  assert.equal(old.almanac.carrot.discovered,true);
  assert.equal(old.plots[7].cropId,'carrot');
  assert.equal(old.harvested.carrot.golden,2);
  assert.deepEqual(old.claimedMilestones,['m_4']);
  assert.equal(old.coins,845);
  assert.equal(saveGame(old,false,db),null);
  assert.deepEqual(readSaves(db).state,old);
  assert.deepEqual(readSaves(db).state,old);
});

it('rejects missing plots, swapped indices, unknown crop and unsafe order items', () => {
  for (const corrupt of [(s:any) => s.plots.pop(), (s:any) => s.plots[2].index = 1,
    (s:any) => s.plots[2].cropId = 'constructor', (s:any) => s.orders[0].items = [null]]) {
    const game = JSON.parse(fixture(2));
    corrupt(game);
    assert.equal(parseSave(JSON.stringify(game)).status,'invalid');
  }
});

it('keeps old data if staging, backup, or main write fails', () => {
  const db = new Memory();
  const old = serialize(createNewGameState());
  db.setItem(main,old);
  const next = createNewGameState();
  next.day = 7;
  for (const key of [main+'-pending',main+'-backup',main]) {
    db.fail = key;
    assert.match(saveGame(next,true,db)!,/เต็ม/);
    assert.equal(db.getItem(main),old);
    assert.equal(db.getItem(main+'-pending'),null);
  }
  db.fail = '';
  assert.equal(saveGame(next,true,db),null);
  next.day++;
  assert.equal(saveGame(next,false,db),null);
  assert.equal(db.getItem(main+'-backup'),old);
});

it('refuses a staging readback mismatch', () => {
  const db = new Memory();
  const read = db.getItem.bind(db);
  db.getItem = key => key.endsWith('-pending') ? 'bad' : read(key);
  assert.ok(saveGame(createNewGameState(),false,db));
  assert.equal(db.getItem(main),null);
});

it('validates ownership, unique placement and confirmed replacement', () => {
  const s = createNewGameState();
  assert.equal(placeDecor(s,'slot_0','rose_arch'),s);
  s.ownedDecors = ['rose_arch','white_fence'];
  assert.equal(placeDecor(s,'slot_42','rose_arch'),s);
  const placed = placeDecor(s,'slot_0','rose_arch');
  assert.equal(placeDecor(placed,'slot_0','white_fence'),placed);
  const moved = placeDecor(placed,'slot_2','rose_arch');
  assert.deepEqual(moved.decorSlots,{slot_2:'rose_arch'});
  const changed = placeDecor(moved,'slot_2','white_fence','rose_arch');
  assert.deepEqual(changed.placedDecors,['white_fence']);
  assert.deepEqual(changed.ownedDecors,s.ownedDecors);
});

it('distinguishes completion from target window', () => {
  assert.match(summarizeDays([4,8,null],[3,5]),/มัธยฐาน 6 สำเร็จ 2\/3 ในกรอบ 1\/3/);
});

it('preserves old garden and summary while fitting clothes and reloading',()=>{
  const legacy=parseSave(fixture(3,true));
  assert.ok(legacy.status==='ok');
  assert.equal(legacy.state.avatar,null);
  const avatar=randomAvatar();
  const loaded=parseSave(serialize({...legacy.state,avatar}));
  assert.ok(loaded.status==='ok');
  assert.deepEqual(loaded.state.avatar,avatar);
  for(const k of ['day','coins','pets','lastDaySummary'] as const)
    assert.deepEqual(loaded.state[k],legacy.state[k]);
  assert.deepEqual(advanceToNextDay(loaded.state).avatar,avatar);
});

it('repairs individual invalid appearance IDs without changing valid choices',()=>{
  const a=normalizeAvatar();
  a.bodyId='boy';
  a.partIds.hat=3;
  a.partIds.top=-1;
  a.paletteIds.top=11;
  a.paletteIds.skin=6;
  a.paletteIds.shoes=1.5;
  const loaded=parseSave(serialize({...createNewGameState(),avatar:a}));
  assert.ok(loaded.status==='ok');
  assert.deepEqual(loaded.state.avatar,{bodyId:'boy',faceIds:a.faceIds,partIds:{...starter.partIds,hat:3,top:1},
    paletteIds:{...starter.paletteIds,top:11,shoes:0}});
});

it('keeps presets independent and preserves valid v3 slots on both bodies',()=>{
  for(const body of ['girl','boy'] as const){
    const preset=starterFor(body,4);
    assert.equal(preset.paletteIds.skin,4);
    for(const key of keys){
      const options=wardrobe[body][key];
      assert.ok(options[preset.partIds[key]]);
      for(let i=0;i<options.length;i++){
        preset.partIds[key]=i;
        assert.deepEqual(normalizeAvatar(preset),preset);
      }
      assert.equal(wardrobe.girl[key].some(label=>label!=='ถอดหมวก'&&wardrobe.boy[key].includes(label)),false);
    }
    assert.equal(randomAvatar(body).bodyId,body);
    assert.notDeepEqual(preset.partIds,starterFor(body).partIds);
    assert.deepEqual(normalizeAvatar({bodyId:body}),starterFor(body));
  }
});

it('migrates pre-H.2 faces and repairs corrupt facial choices independently',()=>{
  for(const bodyId of ['boy','girl'] as const){
    const old=starterFor(bodyId,4);
    old.partIds.hat=3;
    const game=createNewGameState();
    const data={...game,avatar:{...old,faceIds:undefined}};
    const parsed=parseSave(JSON.stringify(data));
    assert.ok(parsed.status==='ok');
    assert.deepEqual(parsed.state.avatar,old);
    const faceIds={eyes:1,brows:12,mouth:-2,cheeks:2,iris:5};
    const repaired=parseSave(JSON.stringify({...game,avatar:{...old,faceIds}}));
    assert.ok(repaired.status==='ok');
    assert.deepEqual(repaired.state.avatar,{...old,faceIds:{...faceIds,brows:old.faceIds.brows,mouth:old.faceIds.mouth}});
  }
});

it('keeps a Thai name and layered accessories through saving, sleeping and reloading',()=>{
  const game=createNewGameState();
  game.avatar={...starterFor('girl'),name:'  น้ำ  ฟ้า  ',accessories:{
    glasses:{style:1,color:0},clip:{style:2,color:3},scarf:{style:1,color:4},bag:{style:2,color:9}
  }};
  const copy=parseSave(serialize(advanceToNextDay({ ...game, screen: 'PLAYING' })));
  assert.ok(copy.status==='ok');
  assert.deepEqual(copy.state.avatar,{...game.avatar,name:'น้ำ ฟ้า'});
  assert.equal(nameInfo('กิ้'.repeat(17)).name,'กิ้'.repeat(16));
  assert.equal(nameInfo('   ').name,'');
  assert.equal(nameInfo(null).name,'');
  assert.equal(nameInfo('Mali\u202e  Sky').name,'Mali Sky');
});

it('ignores bad accessory IDs and unknown slots while preserving valid items and old saves',()=>{
  const old=starterFor('boy');
  assert.deepEqual(normalizeAvatar(old),old);
  const input=JSON.parse(JSON.stringify({...old,name:12,accessories:{
    bag:{style:1,color:6},scarf:{style:3,color:0},glasses:{style:2,color:-1},
    clip:null,unknown:{style:1,color:4}
  }}));
  assert.deepEqual(normalizeAvatar(input),{...old,accessories:{bag:{style:1,color:6},glasses:{style:2,color:0}}});
  assert.deepEqual(normalizeAvatar({...old,accessories:{}}),old);
});

it('drops obsolete stock keys in v1 through v3 while retaining known crops', () => {
  for (const version of [1, 2, 3]) {
    const data = JSON.parse(fixture(version));
    for (const field of ['seeds', 'harvested', 'almanac']) data[field].obsolete = 9;
    const loaded = parseSave(JSON.stringify(data));
    assert.equal(loaded.status, 'ok');
    for (const stock of [loaded.state.seeds, loaded.state.harvested, loaded.state.almanac]) {
      assert.equal(Object.hasOwn(stock, 'obsolete'), false);
    }
    assert.equal(loaded.state.harvested.carrot.normal, 3);
    assert.equal(loaded.state.almanac.carrot.discovered, true);
    assert.equal(parseSave(JSON.stringify({ ...data, seeds: [] })).status, 'invalid');
  }
});

it('keeps a playable, exportable session when reading or writing is denied', () => {
  for (const denied of ['getItem', 'setItem'] as const) {
    const db = new Memory();
    db[denied] = () => { throw new DOMException('denied', 'SecurityError'); };
    const session = new SaveSession(db);
    const state = createNewGameState();
    assert.equal(session.save(state, true), null);
    assert.ok(session.temporary);
    assert.equal(session.save({ ...state, coins: 777 }), null);
    assert.equal(session.reloadLibrary().state?.coins, 777);
    assert.equal(JSON.parse(session.exportRaw()!).coins, 777);
    assert.equal(db.data.size, 0);
  }
});

it('exports pending changes and resets to title without reloading a failing garden', () => {
  const db = new Memory();
  const old = fixture(3);
  db.setItem(main, old);
  const session = new SaveSession(db);
  assert.equal(session.exportRaw(), old);
  session.schedule({ ...session.library.state!, coins: 876 }, () => assert.fail());
  assert.equal(JSON.parse(session.exportRaw()!).coins, 876);
  session.reset();
  assert.equal(session.library.state, undefined);
  assert.equal(session.library.copies[0].key, 'recovery');
  assert.deepEqual(session.library.copies[0].state, readSaves(db).state);
  assert.equal(session.exportRaw(), old);
  assert.equal(db.getItem(main), old);
  assert.equal(session.save(createNewGameState(), true), null);
  assert.equal(db.getItem(main + '-backup'), old);
});

it('debounces writes and flushes once on hidden or pagehide', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const page = new EventTarget();
  const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState });
  const db = new Memory();
  const session = new SaveSession(db);
  let next = createNewGameState();
  const flush = t.mock.fn(() => session.save(next));
  const dispose = session.listen(flush, page, doc);
  session.schedule(next, flush);
  t.mock.timers.tick(200);
  next = { ...next, coins: 901 };
  session.schedule(next, flush);
  t.mock.timers.tick(200);
  assert.equal(db.data.size, 0);
  t.mock.timers.tick(100);
  assert.equal(JSON.parse(db.getItem(main)!).coins, 901);
  next = { ...next, coins: 902 };
  session.schedule(next, flush);
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(flush.mock.callCount(), 1);
  doc.visibilityState = 'hidden';
  doc.dispatchEvent(new Event('visibilitychange'));
  page.dispatchEvent(new Event('pagehide'));
  assert.equal(JSON.parse(db.getItem(main)!).coins, 902);
  next = { ...next, coins: 903 };
  session.schedule(next, flush);
  page.dispatchEvent(new Event('pagehide'));
  t.mock.timers.tick(500);
  assert.equal(JSON.parse(db.getItem(main)!).coins, 903);
  assert.equal(flush.mock.callCount(), 3);
  dispose();
});

it('skips unchanged raw saves without migrating and detects external future saves', t => {
  const db = new Memory();
  const state = createNewGameState();
  db.setItem(main, serialize(state));
  const session = new SaveSession(db);
  const writes = t.mock.method(db, 'setItem');
  const random = t.mock.method(Math, 'random');
  assert.equal(session.save({ ...state, activeModal: 'SHOP' }), null);
  assert.equal(writes.mock.callCount(), 0);
  assert.equal(session.save({ ...state, coins: 901 }), null);
  assert.equal(random.mock.callCount(), 0);
  db.setItem(main, '{"saveVersion":9}');
  assert.ok(session.save(state));
  assert.equal(db.getItem(main), '{"saveVersion":9}');
});

it('allows retry after a failed write to an existing garden', () => {
  const db = new Memory();
  const old = fixture(3);
  db.setItem(main, old);
  const session = new SaveSession(db);
  const next = { ...session.library.state!, coins: 938 };
  db.fail = main;
  assert.match(session.save(next)!, /เต็ม/);
  assert.equal(session.temporary, false);
  assert.equal(db.getItem(main), old);
  db.fail = '';
  assert.equal(session.save(next), null);
  assert.equal(readSaves(db).state?.coins, 938);
});

it('m4 floors inventory and energy, bounds extreme counts and preserves fractional sell bonuses', () => {
  for (const version of [1, 2, 3]) {
    const raw = JSON.parse(fixture(version));
    Object.assign(raw, {
      seeds: {carrot: 5.9, corn: 1e300, radish: -4},
      harvested: {carrot: {normal: 1e300, golden: 3.9}},
      energy: 1e300, maxEnergy: 42.9, fertilizerCount: 2.4, permanentSellBonus: .15,
    });
    const result = parseSave(JSON.stringify(raw));
    assert.equal(result.status, 'ok');
    const s = result.state;
    assert.equal(s.seeds.carrot, 5);
    assert.equal(s.seeds.radish, undefined);
    assert.equal(s.seeds.corn, 1_000_000_000);
    assert.deepEqual(s.harvested.carrot, {normal: 1_000_000_000, golden: 3});
    assert.equal(s.fertilizerCount, 2);
    assert.equal(s.maxEnergy, 42);
    assert.equal(s.energy, 42);
    assert.equal(s.permanentSellBonus, .15);
    const again = parseSave(JSON.stringify({...raw, maxEnergy: 1e300, energy: 2.9, fertilizerCount: 1e300}));
    assert.equal(again.status, 'ok');
    assert.equal(again.state.energy, 2);
    assert.equal(again.state.maxEnergy, 1_000_000_000);
    assert.equal(again.state.fertilizerCount, 1_000_000_000);
  }
});

it('initializes return progress for old saves and bounds malformed streaks', () => {
  for (const version of [1, 2, 3]) {
    const raw = JSON.parse(fixture(version));
    raw.rewards = {stamps: 7};
    const old = parseSave(JSON.stringify(raw));
    assert.equal(old.status, 'ok');
    assert.equal(old.state.rewards.stamps, 7);
    assert.equal(old.state.rewards.streak, 0);
    assert.equal(old.state.rewards.lastReturnDay, 0);
    raw.rewards = {lastReturnDay: 999, streak: 999};
    const repaired = parseSave(JSON.stringify(raw));
    assert.equal(repaired.status, 'ok');
    assert.equal(repaired.state.rewards.streak, raw.day);
    assert.equal(repaired.state.rewards.lastReturnDay, raw.day);
  }
});

it('credits work once across resume, save reload, clock jumps and the following morning', () => {
  const s = createNewGameState();
  assert.equal(welcomeBack(s), s);
  s.todayStats.harvestedCount = 1;
  const once = welcomeBack(s);
  assert.equal(once.rewards.stamps, 1);
  assert.equal(welcomeBack({...once, day: 3}, true).rewards.streak, 1);
  const parsed = parseSave(serialize(once));
  assert.equal(parsed.status, 'ok');
  const forward = refresh(parsed.state, once.rewards.date + 500);
  const back = refresh(forward, once.rewards.date - 500);
  assert.equal(welcomeBack(forward), forward);
  assert.equal(welcomeBack(back), back);
  const morning = advanceToNextDay({...back, screen: 'PLAYING'});
  assert.equal(welcomeBack(morning, true), morning);
  assert.equal(morning.rewards.streak, 1);
});

it('credits completed orders on waking, doubles every third stamp and resets after idle garden days', () => {
  let s = createNewGameState();
  for (const total of [1, 2, 4, 5, 6, 8]) {
    s.todayStats.ordersCompleted = 1;
    const morning = advanceToNextDay({...s, screen: 'PLAYING'});
    const loaded = parseSave(serialize(morning));
    assert.equal(loaded.status, 'ok');
    s = welcomeBack(loaded.state, true);
    assert.equal(s.rewards.stamps, total);
    assert.equal(s.rewards.streak, s.day - 1);
    assert.equal(welcomeBack(s, true), s);
  }
  s = welcomeBack(advanceToNextDay({...s, screen: 'PLAYING'}), true);
  assert.equal(s.rewards.streak, 0);
  assert.equal(s.rewards.stamps, 8);
  s.todayStats.harvestedCount = 1;
  assert.equal(welcomeBack(s).rewards.streak, 1);
});

it('rotates previous at a garden day boundary, not on each autosave or reload', () => {
  const db = new Memory();
  const s = createNewGameState();
  const key = main + '-previous';
  assert.equal(saveGame(s, true, db), null);
  assert.equal(saveGame({...s, coins: 200}, false, db), null);
  const beforeSleep = {...s, coins: 220};
  assert.equal(saveGame(beforeSleep, false, db), null);
  assert.equal(db.getItem(key), serialize(s));
  const next = advanceToNextDay({...beforeSleep, screen: 'PLAYING'});
  assert.equal(saveGame(next, false, db), null);
  assert.equal(db.getItem(key), serialize(beforeSleep));
  const session = new SaveSession(db);
  assert.equal(session.save({...next, screen: 'PLAYING', coins: 222}), null);
  assert.equal(db.getItem(key), serialize(beforeSleep));
  assert.equal(readSaves(db).copies.find(c => c.key === key)?.state.coins, 220);
});

it('keeps the damaged raw file downloadable without listing it as a playable copy', () => {
  const db = new Memory();
  db.setItem(main, '{bad');
  assert.equal(saveGame(createNewGameState(), true, db), null);
  const library = readSaves(db);
  assert.equal(library.status, 'ok');
  assert.equal(library.damagedRaw, '{bad');
  assert.equal(library.copies.length, 0);
  assert.equal(readSaves(db, false).damagedRaw, undefined);
});

it('cancels pending saves on remote changes, preserves export and removes storage listeners', t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const page = new EventTarget();
  const doc = Object.assign(new EventTarget(), {visibilityState: 'visible' as DocumentVisibilityState});
  const db = new Memory();
  db.setItem(main, fixture(3));
  const tab = new SaveSession(db);
  const warn = t.mock.fn();
  const local = {...tab.library.state!, coins: 310};
  const flush = t.mock.fn(() => tab.save(local));
  const dispose = tab.listen(flush, page, doc, warn);
  const event = (key: string | null, newValue: string | null) =>
    page.dispatchEvent(Object.assign(new Event('storage'), {key, newValue}));
  tab.schedule(local, flush);
  event(main + '-pending', 'other');
  event(main, db.getItem(main));
  assert.equal(warn.mock.callCount(), 0);
  const other = serialize({...local, coins: 401});
  db.setItem(main, other);
  event(main, other);
  assert.equal(warn.mock.callCount(), 1);
  page.dispatchEvent(new Event('pagehide'));
  t.mock.timers.tick(400);
  assert.equal(flush.mock.callCount(), 0);
  assert.match(tab.save(local)!, /แท็บอื่น/);
  assert.equal(db.getItem(main), other);
  assert.equal(JSON.parse(tab.exportRaw()!).coins, 310);
  event(null, null);
  assert.equal(warn.mock.callCount(), 2);
  dispose();
  event(main, other);
  assert.equal(warn.mock.callCount(), 2);
});

it('protects the newer main slot even before storage event delivery', () => {
  const db = new Memory();
  const a = new SaveSession(db), b = new SaveSession(db);
  const created = createNewGameState();
  assert.equal(a.save(created, true), null);
  assert.match(b.save({...created, coins: 999}, true)!, /แท็บอื่น/);
  assert.equal(a.save({...created, coins: 222}), null);
  assert.equal(readSaves(db).state?.coins, 222);
});
