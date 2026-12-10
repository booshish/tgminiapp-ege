import test from 'node:test';
import assert from 'node:assert/strict';
import {createContentLoader} from './content-source-loader.mjs';
Date.now=()=>Date.parse('2026-12-05T12:01:00.000Z');
const load=createContentLoader();
const {emptyLearningState}=load('src/lib/learning-events.ts');
const {appendCheckedAnswer,appendPracticeSkip}=load('src/lib/learning-mutations.ts');
const {practiceAttemptStatus}=load('src/lib/practice-attempts.ts');
const {getGameSummary,parseGameState}=load('src/lib/gamification.ts');
const {restoreStreak,restoreOverallStreak,restorationOffer,overallRestorationOffer,overallRestorationStatus,streakRestorePeriodMs,trustedStreakTime}=load('src/lib/streak-restoration.ts');
// Small, self-contained task fixtures keep these state-machine tests runnable while the
// retired legacy task bank is intentionally absent from the user-facing runtime.
const tasks=Array.from({length:10},(_,i)=>({id:`restore-test-${i}`,topicId:'test-topic',prototypeId:'test-prototype',
  examType:['ОГЭ'],subjectId:i===5?'physics':'math',level:null,examNumber:1,examYear:2026,examVersionId:'oge-math-2026',
  part:1,answerFormat:'number',difficulty:'standard',title:`Тест ${i}`,prompt:'Чему равно 7?',
  answerRule:{type:'number',value:'7'},solution:[],answerDisplay:'7',source:{kind:'author',label:'test',revision:1},
  scoring:{status:'project-config',maxPrimaryScore:1}}));
const extendedTask={...tasks[0],id:'restore-extended-test',examType:['ЕГЭ'],examNumber:13,examVersionId:'ege-math-profile-2026',
  level:'profile',part:2,answerFormat:'extended',answerRule:{type:'self'},scoring:{status:'project-config',maxPrimaryScore:2}};
let id=0;
const answer=(s,t,correct)=>appendCheckedAnswer(s,t,correct?t.answerRule.value:'987654321',correct,`three:${++id}`,false,'2026-12-05T12:00:00.000Z',true).state;
const roundtrip=s=>({...s,game:parseGameState(JSON.stringify(s.game),s.events)});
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
test('overall recovery restores the prior series once, preserves the error and XP, and uses the seven-day quota window',()=>{
  let s=answer(emptyLearningState,tasks[0],true);s=answer(s,tasks[1],true);s=appendPracticeSkip(s,tasks[2]);
  const offer=overallRestorationOffer(s.game),time=Date.parse('2026-12-05T12:00:00.000Z');
  assert.equal(offer.value,2);const events=structuredClone(s.events),xp=structuredClone(s.game.xpEvents);
  const later=answer(s,tasks[4],true);
  assert.equal(getGameSummary(restoreOverallStreak(later.game,offer.lossId,time)).winStreak,3);
  s={...s,game:restoreOverallStreak(s.game,offer.lossId,time)};
  s=roundtrip(s);assert.equal(getGameSummary(s.game).winStreak,2);
  assert.deepEqual(s.events,events);assert.deepEqual(s.game.xpEvents,xp);
  assert.throws(()=>restoreOverallStreak(s.game,offer.lossId,time+streakRestorePeriodMs));
  s=appendPracticeSkip(s,tasks[3]);const loss=overallRestorationOffer(s.game).lossId;
  s={...s,game:restoreOverallStreak(s.game,loss,time+streakRestorePeriodMs-1)};
  assert.equal(overallRestorationStatus(roundtrip(s).game,time+streakRestorePeriodMs-1).used,2);
  s=appendPracticeSkip(s,tasks[5]);
  const nextWindowLoss=overallRestorationOffer(s.game).lossId;
  s={...s,game:restoreOverallStreak(s.game,nextWindowLoss,time+streakRestorePeriodMs)};
  assert.equal(overallRestorationStatus(roundtrip(s).game,time+streakRestorePeriodMs).used,1);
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
test('overall streak allows three recoveries per fixed seven-day period and rejects a fourth',()=>{
  const start=Date.parse('2026-12-05T12:00:00.000Z');
  let s=answer(emptyLearningState,tasks[0],true);
  const uses=[];
  for(let n=0;n<3;n++){
    const task=tasks[n+1];s=appendPracticeSkip(s,task);
    const offer=overallRestorationOffer(s.game);assert.ok(offer);
    s={...s,game:restoreOverallStreak(s.game,offer.lossId,start+n*60_000)};
    uses.push(overallRestorationStatus(s.game,start+n*60_000));
    if(n<2)s=answer(s,tasks[n+4],true);
    s=roundtrip(s);
  }
  assert.deepEqual(uses.map(status=>status.used),[1,2,3]);
  assert.equal(uses[2].remaining,0);
  s=appendPracticeSkip(s,tasks[7]);
  const fourth=overallRestorationOffer(s.game);
  assert.ok(fourth);
  assert.throws(()=>restoreOverallStreak(s.game,fourth.lossId,start+4*60_000),/Лимит восстановлений общей серии исчерпан/);
});
test('overall recovery quota resets at the exact next seven-day window boundary',()=>{
  const start=Date.parse('2026-12-05T12:00:00.000Z');
  let s=answer(emptyLearningState,tasks[0],true);
  s=appendPracticeSkip(s,tasks[1]);
  let offer=overallRestorationOffer(s.game);
  s={...s,game:restoreOverallStreak(s.game,offer.lossId,start)};
  assert.equal(overallRestorationStatus(roundtrip(s.game),start+streakRestorePeriodMs-1).used,1);
  assert.equal(overallRestorationStatus(roundtrip(s.game),start+streakRestorePeriodMs).used,0);
  s=answer(s,tasks[2],true);s=appendPracticeSkip(s,tasks[3]);offer=overallRestorationOffer(s.game);
  s={...s,game:restoreOverallStreak(s.game,offer.lossId,start+streakRestorePeriodMs)};
  assert.equal(overallRestorationStatus(roundtrip(s.game),start+streakRestorePeriodMs).used,1);
});
test('subject and overall streak recoveries use independent journals and preserve each other\'s projections',()=>{
  const time=Date.parse('2026-12-05T12:00:00.000Z');
  let s=answer(emptyLearningState,tasks[0],true);s=appendPracticeSkip(s,tasks[1]);
  const subjectOffer=restorationOffer(s.game);
  s={...s,game:restoreStreak(s.game,subjectOffer.lossId,time)};
  let summary=getGameSummary(roundtrip(s).game);
  assert.equal(summary.subjects.find(subject=>subject.subjectId===tasks[0].subjectId).winStreak,1);
  assert.equal(summary.winStreak,0);
  assert.equal(overallRestorationStatus(s.game,time).used,0);
  const overallOffer=overallRestorationOffer(s.game);
  s={...s,game:restoreOverallStreak(s.game,overallOffer.lossId,time)};
  summary=getGameSummary(roundtrip(s).game);
  assert.equal(summary.winStreak,1);
  assert.equal(summary.subjects.find(subject=>subject.subjectId===tasks[0].subjectId).winStreak,1);
  assert.equal(s.game.subjectStreakRecoveries.length,1);
  assert.equal(s.game.overallStreakRecoveries.length,1);
  assert.equal(overallRestorationStatus(s.game,time).used,1);
});
test('legacy recovery data migrates without losing streak, history, XP, or the current-period usage',()=>{
  let s=answer(emptyLearningState,tasks[0],true);s=appendPracticeSkip(s,tasks[1]);
  const offer=restorationOffer(s.game),time=Date.parse('2026-12-05T12:00:00.000Z');
  s={...s,game:restoreStreak(s.game,offer.lossId,time)};
  const legacy=structuredClone(s);
  legacy.game.streakRecoveries=legacy.game.subjectStreakRecoveries;
  delete legacy.game.subjectStreakRecoveries;
  delete legacy.game.overallStreakRecoveries;
  delete legacy.game.overallStreakRecoveryPeriod;
  const migrated=roundtrip(legacy);
  assert.deepEqual(migrated.events,s.events);
  assert.deepEqual(migrated.game.xpEvents,s.game.xpEvents);
  assert.equal(getGameSummary(migrated.game).subjects.find(subject=>subject.subjectId===tasks[0].subjectId).winStreak,1);
  assert.equal(overallRestorationStatus(migrated.game,time).used,1);
  assert.throws(()=>restoreOverallStreak(migrated.game,offer.lossId,time),/восстановление сейчас недоступно/);
  assert.equal(overallRestorationStatus(roundtrip(migrated.game),time).used,1);
});
test('extended practice counts confirmations rather than typing; full self-grade completes, three partial grades fail without new XP',()=>{
  const {recordSelfAssessment}=load('src/lib/gamification.ts'),{getTaskXPScoringRule}=load('src/lib/exam-scores.ts');
  const t=extendedTask;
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
 s={...s,game:restoreOverallStreak(s.game,overallRestorationOffer(s.game).lossId,Date.UTC(2026,11,5))};
 assert.equal(getGameSummary(roundtrip(s).game).winStreak,3);
 assert.deepEqual(s.game.xpEvents,xp);
});
