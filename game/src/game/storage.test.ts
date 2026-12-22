import {nameInfo,normalizeAvatar,starter,randomAvatar,starterFor,wardrobe,keys} from './avatar';
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { advanceToNextDay, createNewGameState, placeDecor, SAVE_STORAGE_KEY as main, LEGACY_SAVE_STORAGE_KEY as legacy } from './engine';
import { parseSave, readSaves, saveGame, serialize } from './storage';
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
  return JSON.stringify({ ...(sleep ? advanceToNextDay(game) : game),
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
  const copy=parseSave(serialize(advanceToNextDay(game)));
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
