import test from 'node:test';import assert from 'node:assert/strict';
import {batchTasks,verifyBatch}from './oge10-author-batch.mjs';import{publishedCorpus}from './import-tasks.mjs';import{createContentLoader}from './content-source-loader.mjs';
test('80 new original tasks have 10 per prototype and independently recomputed exact keys',()=>{
 const tasks=batchTasks();assert.equal(tasks.length,80);assert.equal(new Set(tasks.map(t=>t.id)).size,80);assert.equal(verifyBatch(tasks).length,80);
 const groups=Object.groupBy(tasks,t=>t.editorialPrototypeId);assert.equal(Object.keys(groups).length,8);for(const g of Object.values(groups)){assert.equal(g.length,10);assert.equal(new Set(g.map(t=>t.answerDisplay)).size,10);}
 const corpus=publishedCorpus();const l=createContentLoader(),tax=l('src/lib/task-taxonomy.ts');
 for(const t of tasks){assert.deepEqual(corpus.find(r=>r.id===t.id),t);assert.deepEqual(t.examType,['ОГЭ']);assert.equal(t.examNumber,10);assert.equal(t.subjectId,'math');assert.equal(tax.getTaskClassification(t.id).status,'authored-family-reviewed');}
 assert.equal(new Set(tasks.map(t=>tax.getTaskClassification(t.id).subtypeId)).size,8);
 const bank=l('src/lib/tasks.ts');assert.equal(bank.getPracticeTaskCount({examType:'ОГЭ',subjectId:'math',examNumber:10,publicOnly:true}),83);
 assert.equal(bank.getPracticeTaskCount({examType:'ЕГЭ',subjectId:'math',examNumber:10,publicOnly:true}),0);
});
