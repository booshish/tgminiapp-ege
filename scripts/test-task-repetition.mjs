import {hydrateCurrentBank} from './fixtures/current-bank.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createContentLoader} from './content-source-loader.mjs';
const load=createContentLoader();
const {emptyLearningState,parseLearningState}=load('src/lib/learning-events.ts');
const {appendCheckedAnswer,appendPracticeSkip}=load('src/lib/learning-mutations.ts');
const practiceBank=await hydrateCurrentBank(load);
const {practiceAttemptStatus}=load('src/lib/practice-attempts.ts');
const {currentlySolved,lastSuccessfulSolution}=load('src/lib/task-repetition.ts');
const {practiceStatuses,visiblePracticeIds}=load('src/lib/practice-view.ts');
const tasks=practiceBank.filter(t=>t.part===1&&t.answerRule.type==='number'&&t.examNumber).slice(0,3);
const base=Date.parse('2026-12-01T10:00:00.000Z');
let now=base,id=0;Date.now=()=>now;
const answer=(s,t=tasks[0],correct=true)=>appendCheckedAnswer(s,t,correct?t.answerRule.value:'9999',correct,`repeat:${++id}`,false,new Date(now).toISOString(),true).state;
const reload=s=>parseLearningState(JSON.stringify(s));
test('new and old settings default to 72 hours; all exact boundaries are absolute',()=>{
 assert.equal(emptyLearningState.repetitionHours,72);assert.equal(reload({...emptyLearningState,repetitionHours:undefined}).repetitionHours,72);
 for(const hours of [24,72,168]){
  now=base;let s=answer({...emptyLearningState,repetitionHours:hours});const before=JSON.stringify(s);
  assert.ok(currentlySolved(s,tasks[0].id,base+hours*3600000-1));
  assert.equal(currentlySolved(s,tasks[0].id,base+hours*3600000),false);
  assert.equal(JSON.stringify(s),before);
 }
});
test('independent tasks, interval changes, filter and reload preserve the complete ledger',()=>{
 now=base;let s=answer({...emptyLearningState,repetitionHours:168});now+=3600000;s=answer(s,tasks[1]);
 const events=s.events,xp=s.game;now=base+24*3600000;
 s={...s,repetitionHours:24};
 assert.deepEqual(visiblePracticeIds(tasks.slice(0,2).map(t=>t.id),practiceStatuses(s),true),[tasks[0].id]);
 assert.equal(practiceAttemptStatus(reload(s),tasks[0].id).closed,false);
 s={...s,repetitionHours:168};assert.ok(currentlySolved(s,tasks[0].id));
 assert.deepEqual(reload(s).events,events);assert.deepEqual(reload(s).game,xp);
});
test('repeat success renews the deadline, keeps XP and streak and cannot be submitted twice',()=>{
 now=base;let s=answer({...emptyLearningState,repetitionHours:24});const firstXP=s.game.xpEvents;const checks=s.game.checks;
 now+=24*3600000;assert.equal(practiceAttemptStatus(s,tasks[0].id).attempts,0);
 s=answer(s);assert.equal(lastSuccessfulSolution(s,tasks[0].id).timestamp,now);
 assert.deepEqual(s.game.xpEvents,firstXP);assert.deepEqual(s.game.checks,checks);
 assert.throws(()=>answer(s),/завершено/);
 assert.ok(currentlySolved(reload(s),tasks[0].id,now+24*3600000-1));
 assert.equal(currentlySolved(s,tasks[0].id,now+24*3600000),false);
});
test('errors, skip and drafts do not start a deadline; undated legacy success is repeatable without changing history',()=>{
 now=base;let s=answer(emptyLearningState,tasks[0],false);s=appendPracticeSkip(s,tasks[1]);
 for(const t of tasks)assert.equal(lastSuccessfulSolution(s,t.id).timestamp,null);
 assert.equal(practiceAttemptStatus(s,tasks[1].id).closed,true);
 s={...s,legacyRecords:[{taskId:tasks[2].id,correct:true,attempts:5}]};
 assert.equal(practiceAttemptStatus(s,tasks[2].id).closed,false);
 assert.equal(currentlySolved(s,tasks[2].id),false);
 assert.deepEqual(reload(s).legacyRecords,s.legacyRecords);
});
