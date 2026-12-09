import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContentLoader} from './content-source-loader.mjs';
import {verifyRetiredBank} from './verify-retired-bank.mjs';
import {assertTaskExpansionAllowed} from './import-tasks.mjs';

test('exactly 6279 inventory IDs are retired; all 363 protected payloads and lazy number counts remain intact',()=>{
 assert.deepEqual(verifyRetiredBank(),{removed:6279,bundled:1816,lazy:4463,packagesRemoved:202,preserved:363});
 assert.throws(()=>assertTaskExpansionAllowed({id:'triangle-sine'}),/Retired task/);
});
test('unknown drafts and retired checked/self-work states survive repeated read/save/reload without appearing as practice candidates',()=>{
 const load=createContentLoader(),{parseStoredPractice,serializeStoredPractice}=load('src/lib/practice-storage.ts'),p=load('src/lib/practice.ts');
 const draft={...p.emptyTaskState(),answer:'0,6',selfWork:'Сохранённое решение',selfDraftScore:2,attempt:{id:'saved-verdict',correct:true},solutionViewed:true,solutionVisible:true};
 let saved={version:2,catalog:p.defaultCatalogSelection(),sessions:{},activeId:null,taskStates:{'triangle-sine':draft,'unknown-task':{...p.emptyTaskState(),answer:'черновик'}}};
 for(let i=0;i<3;i++){saved=parseStoredPractice(serializeStoredPractice(saved));assert.deepEqual(saved.taskStates['triangle-sine'],draft);assert.equal(saved.taskStates['unknown-task'].answer,'черновик');}
 assert.ok(!load('src/lib/tasks.ts').getPracticeTaskIds({examType:'ОГЭ',subjectId:'math'}).includes('triangle-sine'));
});
test('retired learning answers, error history, old records, XP and streak survive reload; no new XP is created',()=>{
 const load=createContentLoader(),le=load('src/lib/learning-events.ts');
 let fixture=JSON.parse(readFileSync('docs/task-bank-retirement-progress-fixture.json','utf8'));
 fixture.legacyRecords=[{taskId:'triangle-sine',attempts:2,correct:true}];
 const error={...fixture.events[0],id:'retired-error',taskId:'probability-balls',correct:false,answer:'0',prototypeId:'classical-probability',topicId:'probability',examNumber:10};fixture.events.push(error);
 const expectedEvents=structuredClone(fixture.events),expectedGame=structuredClone(fixture.game);
 for(let i=0;i<3;i++){
  fixture=le.parseLearningState(JSON.stringify(fixture));
  assert.deepEqual(fixture.events,expectedEvents);assert.deepEqual(fixture.game,expectedGame);
  assert.deepEqual(fixture.legacyRecords,[{taskId:'triangle-sine',attempts:2,correct:true}]);
  assert.doesNotThrow(()=>le.getAnalytics(fixture));
 }
});
test('retired bookmarks stay stored while resolution cannot show the removed task',()=>{
 const load=createContentLoader(),s=load('src/lib/study-tools.ts');
 const catalog={tasks:[],topics:[]};let saved={version:2,bookmarks:[{key:'task:triangle-sine',kind:'task',itemId:'triangle-sine',examType:'ОГЭ',createdAt:'2026-12-09T12:00:00.000Z'}]};
 for(let i=0;i<3;i++){const restored=s.parseStudyToolsState(JSON.stringify(saved),catalog);assert.deepEqual(restored,saved);assert.equal(s.resolveBookmark(restored.bookmarks[0],catalog),undefined);saved=restored;}
});
test('early legacy counts and already earned streak checks remain readable without recreating retired tasks',()=>{
 const load=createContentLoader(),le=load('src/lib/learning-events.ts');
 const counts=le.parseLearningState(JSON.stringify({version:1,records:[{taskId:'triangle-sine',attempts:4,correct:true}]}));
 assert.equal(le.getAnalytics(counts).attempts,4);assert.equal(le.getAnalytics(counts).solved,1);
 const fixture=JSON.parse(readFileSync('docs/task-bank-retirement-progress-fixture.json','utf8'));
 for(const field of ['part','examVersionId','examYear','answerFormat'])delete fixture.events[0][field];
 const restored=le.parseLearningState(JSON.stringify(fixture));assert.deepEqual(restored.events,fixture.events);assert.deepEqual(restored.game.checks,fixture.game.checks);
});
