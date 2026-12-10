import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContentLoader} from './content-source-loader.mjs';
import {hydrateCurrentBank} from './fixtures/current-bank.mjs';
import {publishedCorpus} from './import-tasks.mjs';

// A linear scan of the actual retained payloads is the oracle for indexed queries.
function oracle(load,filter){
 const definition=load('src/lib/exams.ts').getExamDefinition(filter);
 if(!definition?.available)return [];
 const classify=load('src/lib/task-taxonomy.ts').getTaskClassification;
 return publishedCorpus().map(load('src/lib/task-placement.ts').getTaskView).filter(t=>{
  const c=classify(t.id);
  return t.examType[0]===definition.examType&&t.subjectId===definition.subjectId&&t.level===definition.level
   &&t.availability!=='history-only'&&(!filter.examNumber||t.examNumber===filter.examNumber)
   &&(!filter.part||t.part===filter.part)&&(!filter.prototypeId||t.prototypeId===filter.prototypeId)
   &&(!filter.taxonomyTopicId||c.topicId===filter.taxonomyTopicId)&&(!filter.subtopicId||c.subtopicId===filter.subtopicId)
   &&(!filter.subtypeId||c.subtypeId===filter.subtypeId)&&(!filter.sourceCategoryId||c.sourceCategoryId===filter.sourceCategoryId);
 });
}
test('indexed queries preserve retained package order/counts for every active exam number and part',async()=>{
 const load=createContentLoader(),now=load('src/lib/tasks.ts');
 const definitions=load('src/lib/exams.ts').getAvailableExamDefinitions();
 const filters=definitions.flatMap(model=>[undefined,...model.numbers.map(n=>n.number),99].flatMap(examNumber=>[undefined,1,2,3].map(part=>({examType:model.examType,subjectId:model.subjectId,level:model.level,examNumber,part}))));
 assert.equal(now.practiceBank.length,0);
 const expected=filters.map(filter=>oracle(load,filter));
 for(let i=0;i<filters.length;i++){assert.deepEqual(now.getPracticeTaskIds(filters[i]),expected[i].map(t=>t.id));assert.equal(now.getPracticeTaskCount(filters[i]),expected[i].length);assert.deepEqual(now.getPracticeTasks(filters[i]),[]);}
 await hydrateCurrentBank(load);
 for(let i=0;i<filters.length;i++){assert.deepEqual(now.getPracticeTaskIds(filters[i]),expected[i].map(t=>t.id));assert.deepEqual(new Map(now.getPracticeTasks(filters[i]).map(t=>[t.id,t])),new Map(expected[i].map(t=>[t.id,t])));}
});
test('query cache composes taxonomy/source/prototype constraints, bounds churn and owns no mutable session arrays',async()=>{
 const load=createContentLoader(),now=load('src/lib/tasks.ts');await hydrateCurrentBank(load);
 const records=load('src/lib/task-taxonomy.ts');
 for(const t of publishedCorpus().filter((_,i)=>i%10===0)){
  const c=records.getTaskClassification(t.id),filter={examType:t.examType[0],subjectId:t.subjectId,level:t.level,examNumber:t.examNumber,taxonomyTopicId:c.topicId,subtopicId:c.subtopicId,subtypeId:c.subtypeId,sourceCategoryId:c.sourceCategoryId};
  for(const variant of [filter,{...filter,sourceCategoryId:'fipi-demo'},{...filter,prototypeId:'unavailable-prototype'}]){
   const expected=oracle(load,variant);assert.deepEqual(now.getPracticeTaskIds(variant),expected.map(t=>t.id));assert.equal(now.getPracticeTaskCount(variant),expected.length);
  }
 }
 const filter={examType:'ОГЭ',subjectId:'math',examNumber:10},expected=oracle(load,filter).map(t=>t.id),mutable=now.getPracticeTaskIds(filter);
 assert.ok(expected.length>0);mutable.reverse();mutable.push('not-a-task');assert.deepEqual(now.getPracticeTaskIds(filter),expected);
 for(let i=0;i<800;i++)assert.deepEqual(now.getPracticeTaskIds({...filter,prototypeId:`cache-churn-${i}`}),[]);
 assert.deepEqual(now.getPracticeTaskIds(filter),expected);
 const model=load('src/lib/exams.ts').getExamDefinition(filter),available=model.available;
 try{model.available=false;assert.equal(now.getPracticeTaskCount(filter),0);assert.deepEqual(now.getPracticeTasks(filter),[]);}finally{model.available=available;}
 assert.deepEqual(now.getPracticeTaskIds(filter),expected);
});
test('verified append invalidates loaded indexes without changing candidate IDs, drafts or integrity gates',()=>{
 const load=createContentLoader(),now=load('src/lib/tasks.ts'),index=load('src/lib/task-package-index.ts').taskPackageIndex;
 const filter={examType:'ОГЭ',subjectId:'math',examNumber:10},initial=now.getPracticeTaskIds(filter),loaded=now.getPracticeTasks(filter).length;
 const shard=index.find(p=>p.tasks.some(t=>t.examNumber===10)),tasks=JSON.parse(readFileSync(`public/task-packages/${shard.file}`,'utf8'));
 assert.throws(()=>now.registerTaskPackage([{...tasks[0],id:'unapproved-id'}]),/Unapproved/);assert.equal(now.getPracticeTasks(filter).length,loaded);
 now.registerTaskPackage(tasks);assert.deepEqual(now.getPracticeTasks(filter),tasks.map(load('src/lib/task-placement.ts').getTaskView));assert.deepEqual(now.getPracticeTaskIds(filter),initial);
 const p=load('src/lib/practice.ts'),s=load('src/lib/practice-storage.ts'),selection=p.normalizeCatalogSelection({...filter,exam:filter.examType,mode:'number'});
 const session=p.rememberPracticePosition(p.createPracticeSession('perf-preserved',selection,initial[0]),initial[0],1);session.taskIds.reverse();
 assert.deepEqual(now.getPracticeTaskIds(filter),initial);
 const data={version:2,catalog:selection,sessions:{[session.id]:session},activeId:session.id,taskStates:{[initial[0]]:{...p.emptyTaskState(),answer:'неотправленный черновик'}}};
 const restored=s.parseStoredPractice(s.serializeStoredPractice(data));assert.equal(restored.sessions[session.id].lastTaskId,initial[0]);assert.equal(restored.taskStates[initial[0]].answer,data.taskStates[initial[0]].answer);
});
