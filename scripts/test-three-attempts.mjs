import test from 'node:test';
import assert from 'node:assert/strict';
import {createContentLoader} from './content-source-loader.mjs';
Date.now=()=>Date.parse('2026-12-05T12:01:00.000Z');
const load=createContentLoader(),{practiceBank}=load('src/lib/tasks.ts');
const {emptyLearningState,parseLearningState}=load('src/lib/learning-events.ts');
const {appendCheckedAnswer,appendPracticeSkip}=load('src/lib/learning-mutations.ts');
const {practiceAttemptStatus}=load('src/lib/practice-attempts.ts');
const {getGameSummary}=load('src/lib/gamification.ts');
const {restoreStreak,restorationOffer,streakRestorePeriodMs,trustedStreakTime}=load('src/lib/streak-restoration.ts');
const tasks=practiceBank.filter(t=>t.part===1&&t.answerRule.type==='number'&&t.examNumber).slice(0,8);
let id=0;
const answer=(s,t,correct)=>appendCheckedAnswer(s,t,correct?t.answerRule.value:'987654321',correct,`three:${++id}`,false,'2026-12-05T12:00:00.000Z',true).state;
const roundtrip=s=>parseLearningState(JSON.stringify(s));
test('right on attempts 1, 2 and 3 preserves the existing series and awards no duplicate XP',()=>{
  for(const n of [1,2,3]){
    let s=answer(emptyLearningState,tasks[0],true);
    const xp=s.game.xpEvents;
    for(let i=1;i<n;i++){
      s=answer(s,tasks[1],false);assert.equal(getGameSummary(s.game).winStreak,1);
      s=roundtrip(s);assert.equal(practiceAttemptStatus(s,tasks[1].id).attempts,i);
    }
    s=answer(s,tasks[1],true);assert.equal(getGameSummary(s.game).winStreak,2);
    assert.equal(practiceAttemptStatus(s,tasks[1].id).closed,true);
    const saved=roundtrip(s);assert.equal(getGameSummary(saved.game).winStreak,2);
    assert.throws(()=>answer(saved,tasks[1],true),/завершено/);
    assert.ok(saved.game.xpEvents.length>=xp.length);
    assert.deepEqual(roundtrip(saved).game.xpEvents,saved.game.xpEvents);
  }
});
test('third wrong answer closes permanently; reload, new session/view and a legacy caller cannot grant fourth attempt',()=>{
  let s=answer(emptyLearningState,tasks[0],true);
  for(let n=1;n<=3;n++){
    s=answer(s,tasks[1],false);s=roundtrip(s);
    assert.equal(practiceAttemptStatus(s,tasks[1].id).attempts,n);
    assert.equal(getGameSummary(s.game).winStreak,n===3?0:1);
  }
  assert.throws(()=>answer(s,tasks[1],true),/завершено/);
  assert.throws(()=>appendCheckedAnswer(s,tasks[1],tasks[1].answerRule.value,true,'legacy-fourth'),/завершено/);
  const practice=load('src/lib/practice.ts');
  const selection=practice.normalizeCatalogSelection({exam:tasks[1].examType[0],subjectId:tasks[1].subjectId,mode:'number',examNumber:tasks[1].examNumber});
  practice.createPracticeSession('new-mode-or-back',selection,tasks[1].id);
  assert.equal(practiceAttemptStatus(roundtrip(s),tasks[1].id).closed,true);
});
test('skip is one persistent terminal error without checking an answer, removing history or changing XP',()=>{
  let s=answer(emptyLearningState,tasks[0],true),xp=s.game.xpEvents;
  s=appendPracticeSkip(s,tasks[1]);assert.equal(getGameSummary(s.game).winStreak,0);
  assert.deepEqual(s.game.xpEvents,xp);
  assert.equal(practiceAttemptStatus(roundtrip(s),tasks[1].id).skipped,true);
  assert.throws(()=>answer(roundtrip(s),tasks[1],true),/завершено/);
  assert.equal(appendPracticeSkip(s,tasks[1]),s);
});
test('recovery restores the prior series once, preserves the error and XP, and needs seven trusted days',()=>{
  let s=answer(emptyLearningState,tasks[0],true);s=answer(s,tasks[1],true);s=appendPracticeSkip(s,tasks[2]);
  const offer=restorationOffer(s.game),time=Date.parse('2026-12-05T12:00:00.000Z');
  assert.equal(offer.value,2);const events=structuredClone(s.events),xp=structuredClone(s.game.xpEvents);
  const later=answer(s,tasks[4],true);
  assert.equal(getGameSummary(restoreStreak(later.game,offer.lossId,time)).winStreak,3);
  s={...s,game:restoreStreak(s.game,offer.lossId,time)};
  s=roundtrip(s);assert.equal(getGameSummary(s.game).winStreak,2);
  assert.deepEqual(s.events,events);assert.deepEqual(s.game.xpEvents,xp);
  assert.throws(()=>restoreStreak(s.game,offer.lossId,time+streakRestorePeriodMs));
  s=appendPracticeSkip(s,tasks[3]);const loss=restorationOffer(s.game).lossId;
  for(const localNow of [0,Date.parse('2099-01-01')]){
    const old=Date.now;try{Date.now=()=>localNow;assert.throws(()=>restoreStreak(s.game,loss,time+streakRestorePeriodMs-1));}finally{Date.now=old;}
  }
  s={...s,game:restoreStreak(s.game,loss,time+streakRestorePeriodMs)};
  assert.equal(getGameSummary(roundtrip(s).game).winStreak,2);
});
test('trusted clock uses the actual server header and fails closed offline or without a Date header',async()=>{
  const old=globalThis.fetch;
  try{
    globalThis.fetch=async()=>new Response(null,{headers:{Date:'Sat, 05 Dec 2026 12:00:00 GMT'}});
    assert.equal(await trustedStreakTime(),Date.parse('2026-12-05T12:00:00.000Z'));
    globalThis.fetch=async()=>new Response(null);await assert.rejects(trustedStreakTime);
    globalThis.fetch=async()=>{throw Error('offline');};await assert.rejects(trustedStreakTime);
  }finally{globalThis.fetch=old;}
});
test('extended practice counts confirmations rather than typing; full self-grade completes, three partial grades fail without new XP',()=>{
  const {recordSelfAssessment}=load('src/lib/gamification.ts'),{getTaskXPScoringRule}=load('src/lib/exam-scores.ts');
  const t=practiceBank.find(t=>t.part===2&&t.answerRule.type==='self'&&getTaskXPScoringRule(t));
  assert.ok(t);const rule=getTaskXPScoringRule(t);
  const skipped=roundtrip(appendPracticeSkip(answer(emptyLearningState,tasks[0],true),t));
  assert.equal(practiceAttemptStatus(skipped,t.id).skipped,true);
  assert.equal(getGameSummary(skipped.game).winStreak,0);
  for(const finalScore of [0,rule.maxPrimaryScore]){
    let s=answer(emptyLearningState,tasks[0],true);
    const xp=getGameSummary(s.game).totalXP;
    for(let i=1;i<=3;i++){
      assert.equal(practiceAttemptStatus(s,t.id).closed,false);
      const event={kind:'self_assessed',practiceAttempt:true,id:`self:${++id}`,taskId:t.id,topicId:t.topicId,prototypeId:t.prototypeId,
        examType:t.examType[0],subjectId:t.subjectId,level:t.level,examNumber:t.examNumber,examVersionId:t.examVersionId,examYear:t.examYear,
        part:2,answerFormat:'extended',createdAt:'2026-12-05T12:00:00.000Z',score:i===3?finalScore:0,maxScore:rule.maxPrimaryScore};
      const game=recordSelfAssessment(s.game,event,s.events,rule);
      s=roundtrip({...s,game,events:[...s.events,event]});
      assert.equal(practiceAttemptStatus(s,t.id).attempts,i);
    }
    assert.equal(practiceAttemptStatus(s,t.id).closed,true);
    assert.equal(getGameSummary(s.game).winStreak,finalScore?2:0);
    assert.equal(getGameSummary(s.game).totalXP,xp+finalScore);
  }
});
test('first success and sequential successes project from the journal without render side effects',()=>{
 let s=emptyLearningState;
 assert.equal(getGameSummary(s.game).winStreak,0);
 for(let i=0;i<3;i++){
  s=answer(s,tasks[i],true);
  for(let render=0;render<4;render++)assert.equal(getGameSummary(s.game).winStreak,i+1);
  s=roundtrip(s);assert.equal(getGameSummary(s.game).winStreak,i+1);
 }
 const xp=s.game.xpEvents;
 s=appendPracticeSkip(s,tasks[3]);assert.equal(getGameSummary(s.game).winStreak,0);
 s={...s,game:restoreStreak(s.game,restorationOffer(s.game).lossId,Date.UTC(2026,11,5))};
 assert.equal(getGameSummary(roundtrip(s).game).winStreak,3);
 assert.deepEqual(s.game.xpEvents,xp);
});
