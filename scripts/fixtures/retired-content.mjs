import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContentLoader} from '../content-source-loader.mjs';
import {publishedCorpus} from '../import-tasks.mjs';
const inventory=JSON.parse(readFileSync(new URL('../../docs/task-bank-removal-inventory-20261209.json',import.meta.url),'utf8'));
export function retiredCollection(file,exportName,formerCount){
 const entry=inventory.sources.find(s=>s.file===file&&s.export===exportName);assert.ok(entry);assert.equal(entry.records,formerCount);
 const load=createContentLoader();assert.deepEqual(load(file)[exportName],[]);
 const retired=new Set(inventory.proposedRetiredIds),current=publishedCorpus();
 assert.ok(current.every(t=>!retired.has(t.id)));
 assert.deepEqual(new Set(current.map(t=>t.id)),new Set(load('src/lib/task-bank-availability.ts').availableTaskIds));
}
export function retiredNumber(exam,number){
 const load=createContentLoader(),filter={examType:exam,subjectId:'math',examNumber:number,...(exam==='ЕГЭ'?{level:'profile'}:{})};
 const retired=new Set(inventory.proposedRetiredIds);assert.ok(load('src/lib/tasks.ts').getPracticeTaskIds(filter).every(id=>!retired.has(id)));
}
