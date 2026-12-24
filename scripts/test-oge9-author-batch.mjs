import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generateBatch,verifyBatch} from './oge9-author-batch.mjs';
import {publishedCorpus,structuralIssues} from './import-tasks.mjs';
import {createContentLoader} from './content-source-loader.mjs';
const catalog=JSON.parse(readFileSync('docs/oge36-prototypes.json')).prototypes.filter(p=>p.number===9);
test('OGE 9: eighty independently verified equations cover eight source-confirmed prototypes',()=>{
 const tasks=generateBatch();assert.equal(tasks.length,80);assert.equal(verifyBatch(tasks).length,80);assert.equal(new Set(tasks.map(t=>t.id)).size,80);assert.equal(new Set(tasks.map(t=>t.conditionLatex)).size,80);
 for(const p of catalog)assert.equal(tasks.filter(t=>t.editorialPrototypeId===p.id).length,10,p.id);
 const audit=JSON.parse(readFileSync('docs/oge9-source-audit.json'));assert.equal(audit.totalInspected,36);assert.deepEqual(audit.unreadableVariants,[]);
 for(const t of tasks){assert.deepEqual(structuralIssues(t),[]);assert.equal(t.examNumber,9);assert.equal(t.subjectId,'math');assert.deepEqual(t.examType,['ОГЭ']);}
});
test('OGE 9: published tasks load through normal filters and retain author corpus',async()=>{
 const corpus=publishedCorpus(),batch=corpus.filter(t=>t.examNumber===9);assert.deepEqual(batch,generateBatch());assert.equal(corpus.filter(t=>t.examNumber===10).length,83);for(const [n,c] of [[6,130],[7,80],[8,70]])assert.equal(corpus.filter(t=>t.examNumber===n).length,c);
 const load=createContentLoader(),bank=load('src/lib/tasks.ts'),{ensureTaskPackages}=load('src/lib/task-packages.ts'),{isTaskAvailableToUser}=load('src/lib/task-bank-availability.ts');assert.ok(batch.every(isTaskAvailableToUser));
 const old=globalThis.fetch;globalThis.fetch=async url=>new Response(readFileSync(`public${url}`));try{const filter={examType:'ОГЭ',subjectId:'math',examNumber:9,publicOnly:true};await ensureTaskPackages(filter);assert.equal(bank.getPracticeTasks(filter).length,80);assert.equal(bank.getPracticeTasks({...filter,examType:'ЕГЭ'}).length,0);}finally{globalThis.fetch=old;}
 const {getTaskClassification}=load('src/lib/task-taxonomy.ts');for(const t of batch)assert.equal(getTaskClassification(t.id).subtypeId,`math-subtype-${t.editorialPrototypeId}`);
});
