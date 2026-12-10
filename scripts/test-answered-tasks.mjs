import {hydrateCurrentBank} from './fixtures/current-bank.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createContentLoader} from './content-source-loader.mjs';
const load=createContentLoader();
const {emptyLearningState,parseLearningState}=load('src/lib/learning-events.ts');
const {appendCheckedAnswer,appendPracticeSkip}=load('src/lib/learning-mutations.ts');
const practiceBank=await hydrateCurrentBank(load);
const {answeredResults,pendingPracticeIds,answeredGroups}=load('src/lib/answered-tasks.ts');
const tasks=practiceBank.filter(t=>t.part===1&&t.answerRule.type==='number'&&t.examNumber).slice(0,3);
const base=Date.parse('2026-12-08T12:00:00.000Z');Date.now=()=>base;
const answer=(s,t,correct)=>appendCheckedAnswer(s,t,correct?t.answerRule.value:'9876543',correct,`history:${t.id}`,false,new Date(base).toISOString(),true).state;
test('only terminal results leave main practice; intermediate wrong answers retain the task',()=>{
 let s=emptyLearningState;const ids=tasks.map(t=>t.id);const before=JSON.stringify(s);
 assert.deepEqual(pendingPracticeIds(ids,s),ids);assert.equal(JSON.stringify(s),before);
 s=answer(s,tasks[0],true);s=answer(s,tasks[1],false);
 assert.deepEqual(pendingPracticeIds(ids,s),[tasks[1].id,tasks[2].id]);
 assert.equal(answeredResults(s).has(tasks[1].id),false);
 s=appendCheckedAnswer(s,tasks[1],'9876543',false,'second',false,new Date(base).toISOString(),true).state;
 assert.ok(pendingPracticeIds(ids,s).includes(tasks[1].id));
 assert.equal(answeredResults(s).has(tasks[1].id),false);
 s=appendCheckedAnswer(s,tasks[1],'9876543',false,'third',false,new Date(base).toISOString(),true).state;
 assert.equal(answeredResults(s).get(tasks[0].id).label,'Верно');
 assert.equal(answeredResults(s).get(tasks[1].id).label,'Неверно');
 const loaded=parseLearningState(JSON.stringify(s));
 assert.deepEqual(pendingPracticeIds(ids,loaded),[tasks[2].id]);
 assert.deepEqual(loaded.events,s.events);assert.deepEqual(loaded.game,s.game);
});
test('skip remains a skip/error, never a successful answer',()=>{
 const s=appendPracticeSkip(emptyLearningState,tasks[0]);
 assert.deepEqual(pendingPracticeIds([tasks[0].id],s),[]);
 assert.equal(answeredResults(s).get(tasks[0].id).label,'Пропущено');
 assert.equal(answeredResults(s).get(tasks[0].id).correct,false);
});
test('scheduled repeat returns successful tasks only when due; history remains',()=>{
 let s=answer({...emptyLearningState,repetitionHours:24},tasks[0],true);
 assert.deepEqual(pendingPracticeIds([tasks[0].id],s,base+86400000-1),[]);
 assert.deepEqual(pendingPracticeIds([tasks[0].id],s,base+86400000),[tasks[0].id]);
 assert.ok(answeredResults(s).has(tasks[0].id));
});
test('history groups distinct records by exam, subject and number, not theme',()=>{
 const ids=load('src/lib/task-bank-availability.ts').availableTaskIds.filter(id=>id.startsWith('oge-math-count-ratio-20261205-'));
 const meta=load('src/lib/task-package-index.ts').taskPackageIndex.flatMap(p=>p.tasks).filter(t=>ids.includes(t.id));
 const rows=meta.map((t,i)=>({...t,examNumber:i===2?11:10}));
 const s={...emptyLearningState,legacyRecords:ids.map((id,i)=>({taskId:id,correct:i===0,attempts:3}))};
 const groups=answeredGroups(s,'ОГЭ','math',rows);
 assert.deepEqual(groups.map(g=>[g.number,g.items.length]),[[10,2],[11,1]]);
 assert.equal(new Set(groups.flatMap(g=>g.items.map(i=>i.id))).size,3);
 assert.deepEqual(answeredGroups(s,'ЕГЭ','math',rows),[]);
 assert.deepEqual(answeredGroups(s,'ОГЭ','russian',rows),[]);
});
test('resume skips a completed saved cursor after repeated storage restoration, preserving order and all ledgers',()=>{
 const {nextUnfinishedTaskId}=load('src/lib/answered-tasks.ts');const ids=tasks.map(t=>t.id);
 let s=answer(emptyLearningState,tasks[0],true);const before=JSON.stringify(s);
 for(let i=0;i<3;i++){s=parseLearningState(JSON.stringify(s));assert.equal(nextUnfinishedTaskId(ids,s,ids[0]),ids[1]);}
 assert.deepEqual(s,JSON.parse(before));
 s=answer(s,tasks[1],true);assert.equal(nextUnfinishedTaskId(ids,s,ids[0]),ids[2]);
 s=answer(s,tasks[2],true);assert.equal(nextUnfinishedTaskId(ids,s,ids[2]),undefined);
});
