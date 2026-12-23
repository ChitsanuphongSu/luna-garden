import {recall} from './friendStories';
import {promptFor,moodFor} from './storyDirection';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advance,unlock,stories,today,lookup,restoreJournal} from './stories';
import {createNewGameState,migrateSave} from './engine';
import {jobAction} from './lessons';
import {ids} from './village';
import {serialize,parseSave} from './storage';
import {saleCredit} from './gardenClub';
import {HYBRID_CROPS} from './data';
import type {GameState} from './types';

function reload(s:GameState){
  const loaded=parseSave(serialize(s));
  assert.equal(loaded.status,'ok');
  return loaded.state;
}
test('each story has a stable stamp and three to six lines',()=>{
  assert.equal(new Set(stories.map(c=>c.storyId)).size,stories.length);
  assert.equal(new Set(stories.map(c=>c.rewardId)).size,stories.length);
  assert.ok(stories.every(c=>c.lines.length>=3&&c.lines.length<=6));
});
test('arrival resumes at saved line, and migration archives previous accomplishments without a queue',()=>{
  const s=unlock(createNewGameState());
  s.journal=advance(s.journal,'next');
  assert.deepEqual(reload(s).journal,s.journal);
  const {journal,business,...old}=s;
  old.rewards=saleCredit(s,1);
  old.almanac[HYBRID_CROPS[0].id].discovered=true;
  const migrated=migrateSave(old);
  assert.deepEqual(migrated.journal.skipped,[]);
  assert.deepEqual(migrated.journal.claimed,['stamp-letter','stamp-basket','stamp-moon']);
  assert.deepEqual(migrated.journal.pending,[]);
  const bad=restoreJournal(s,{...journal,pending:['bad','letter','letter'],cursor:999});
  assert.deepEqual(bad.journal.pending,['letter']);
  assert.equal(bad.journal.cursor,0);
});
test('read, skip, disable and replay preserve equal outcomes for sale and hybrid in one day without creek',()=>{
  const base=unlock(createNewGameState());
  const paths=['read','skip','off'].map(mode=>{
    let s={...base,journal:advance(base.journal,mode==='off'?'off':'skip')};
    s=unlock({...s,rewards:saleCredit(s,1),hybridDiscoveryBanner:{cropId:HYBRID_CROPS[0].id,isNew:true,totalSeeds:1,bonusSeed:false,fertilizerBonus:false}});
    if(mode!=='off')assert.deepEqual(s.journal.pending,['basket','moon']);
    while(s.journal.pending.length){
      s.journal=advance(s.journal,'next');
      if(mode==='skip')s.journal=advance(s.journal,'skip');
    }
    const {journal,...rest}=unlock(s);
    assert.equal(journal.claimed.length,3);
    assert.deepEqual(advance(journal,{read:'moon'}).claimed,journal.claimed);
    return {...rest,claimed:journal.claimed};
  });
  assert.deepEqual(paths[0],paths[1]);assert.deepEqual(paths[1],paths[2]);
});
test('all careers and birthdays, all seasonal events, night and stall unlock independently',()=>{
  let s=createNewGameState();
  for(const id of ids)s.bonds[id].score=10;
  s=unlock(s);
  assert.equal(s.journal.claimed.filter(id=>id.startsWith('stamp-heart')).length,8);
  for(const season of ['SPRING','SUMMER','AUTUMN','WINTER'] as const){
    for(const dayOfSeason of [3,6,7])s=unlock({...s,season,dayOfSeason});
  }
  assert.equal(s.journal.claimed.length,21);
  s=unlock({...s,weather:'STARFALL',timePhase:'NIGHT'});
  assert.ok(s.journal.claimed.includes('stamp-stars'));
  s=unlock({...s,business:{...s.business,history:['first sale']}});
  assert.ok(s.journal.claimed.includes('stamp-table'));
});
test('festival postcard and job delivery are independent and idempotent even with stories off',()=>{
  let s=createNewGameState();
  s.journal=advance(s.journal,'off');
  s=unlock({...s,day:7,dayOfSeason:7});
  const event=today(s)!;
  assert.equal(event.trigger,'festival');
  assert.ok(!s.journal.skipped.includes(event.storyId));
  s.journal=advance(s.journal,'join',event);
  assert.deepEqual(advance(reload(s).journal,'join',event).cards,[event.storyId]);
  s.harvested.strawberry={normal:2,golden:0};
  s=jobAction(s,'bouquet','accept',7);
  const done=jobAction(s,'bouquet','deliver',7);
  assert.equal(done.coins,s.coins+60);
  assert.equal(jobAction(done,'bouquet','deliver',7),done);
  assert.ok(lookup(event.storyId));
});

test('first stall sale waits through summary, disabled stories stay unlocked after reopening',()=>{
  const s=unlock(createNewGameState());
  s.journal=advance(s.journal,'skip');
  s.screen='DAY_SUMMARY';
  s.business.history=['sold'];
  const after=unlock(s);
  assert.deepEqual(after.journal.pending,['table']);
  const off=advance(after.journal,'off');
  const later=unlock({...after,journal:off,rewards:saleCredit(after,3)});
  assert.ok(later.journal.claimed.includes('stamp-basket'));
  assert.deepEqual(advance(later.journal,'on').pending,[]);
  assert.equal(later.lesson.status,'active');
});

test('Mochi memories follow affection even with stories disabled and never interrupt petting',()=>{
  let s=unlock(createNewGameState());
  s.journal=advance(s.journal,'off');
  for(const [i,id] of ['doorstep','stitch','homecoming'].entries()){
    assert.ok(!s.journal.claimed.includes('stamp-'+id));
    s.pets.mochi.affection=i+2;
    s=unlock(s);
    assert.ok(s.journal.claimed.includes('stamp-'+id));
    assert.deepEqual(s.journal.pending,[]);
    assert.deepEqual(reload(s).journal,s.journal);
    assert.equal(unlock(s),s);
  }
});
test('a saved reply can be replaced on replay, never grants currency, stamps or extra bond',()=>{
  const s=unlock(createNewGameState());
  const j=advance(s.journal,'next');
  assert.equal(advance(j,{answer:'letter',index:2}),j);
  assert.equal(advance(j,{answer:'stitch',index:0}),j);
  const picked=advance(j,{answer:'letter',index:0});
  assert.equal(reload({...s,journal:picked}).journal.answers.letter,0);
  const replay=advance(advance(picked,'skip'),{answer:'letter',index:1});
  assert.deepEqual(replay,{...advance(j,'skip'),answers:{letter:1}});
  assert.deepEqual(restoreJournal(s,{...j,answers:{bad:0,letter:9}}).journal.answers,{});
});
test('all response points have two distinct lines and a valid speaker cue',()=>{
  for(const c of stories){
    const p=promptFor(c);
    if(!p)continue;
    assert.ok(c.lines[p.at]&&moodFor(c,p.at));
    assert.notEqual(p.options[0][0],p.options[1][0]);
    assert.notEqual(p.options[0][1],p.options[1][1]);
  }
});

test('all 45 chapters have distinct options, with three milestones per villager',()=>{
  assert.equal(stories.length,45);
  assert.equal(new Set(stories.map(c=>JSON.stringify(promptFor(c)!.options))).size,45);
  for(const id of ids){
    const s=createNewGameState();
    for(const [name,score] of [['heart',10],['help',45],['promise',100]] as const){
      s.bonds[id].score=score-1;
      const key=name+'-'+id;
      assert.equal(lookup(key)!.conditions(s),false);
      s.bonds[id].score++;
      assert.equal(lookup(key)!.conditions(s),true);
    }
    const j=unlock(s).journal;
    const answers=[0,1].map(index=>recall(advance(j,{answer:'help-'+id,index}),id));
    assert.ok(answers.every(Boolean));
    assert.notEqual(...answers as [string,string]);
  }
});
test('final letter needs all milestones and persists through skip, disabled stories and reload',()=>{
  const s=createNewGameState();
  s.day=28;s.dayOfSeason=7;s.pets.mochi.affection=4;
  for(const n of ids)s.bonds[n].score=45;
  s.journal.claimed=['stamp-letter','stamp-basket','stamp-moon'];
  const can=(x:GameState)=>unlock(x).journal.claimed.includes('stamp-envelope');
  assert.equal(can(s),false);
  s.day=29;s.dayOfSeason=1;
  s.bonds.win.score=44;
  assert.equal(can(s),false);
  s.bonds.win.score=45;
  assert.equal(can({...s,journal:{...s.journal,claimed:[]}}),false);
  const j=unlock(s).journal;
  assert.deepEqual(j.pending,['envelope']);
  const silent=unlock({...s,journal:advance(s.journal,'off')}).journal;
  assert.deepEqual(silent.claimed,j.claimed);
  assert.deepEqual(silent.pending,[]);
  const saved=advance(advance(silent,{letter:'  กลับบ้าน  '}),{favorite:'envelope'});
  const loaded=reload({...s,journal:saved});
  assert.equal(loaded.journal.letter,'กลับบ้าน');
  assert.deepEqual(loaded.journal.favorites,['envelope']);
  assert.deepEqual(unlock(loaded).journal.pending,[]);
  assert.deepEqual(advance(j,'skip').claimed,saved.claimed);
});
test('upgrading a Q.1 journal archives new memories without auto-playing or marking as skipped',()=>{
  const s=createNewGameState();
  s.pets.mochi.affection=4;s.bonds.rose.score=100;
  const j=restoreJournal(s,{claimed:['stamp-letter'],skipped:['letter'],favorites:['bad','letter','letter'],letter:'locked'}).journal;
  assert.deepEqual(j.skipped,['letter']);
  assert.deepEqual(j.pending,[]);
  assert.ok(j.claimed.includes('stamp-promise-rose'));
  assert.deepEqual(j.favorites,['letter']);
  assert.equal(j.letter,'');
});

test('a star gathering grants its card once and a birthday still takes precedence',()=>{
  const s=unlock({...createNewGameState(),weather:'STARFALL',timePhase:'NIGHT'});
  const c=today(s)!;
  assert.equal(c.trigger,'stars');
  const j=advance(s.journal,'join',c);
  assert.deepEqual(advance(j,'join',c).cards,['stars']);
  assert.deepEqual(reload({...s,journal:j}).journal.cards,['stars']);
  assert.equal(today({...s,dayOfSeason:3})?.trigger,'birthday');
});
