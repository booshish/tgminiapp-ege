import {verifyRetiredBank} from './verify-retired-bank.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roundCycleRows} from './round-cycle-originals.mjs';
import {checkRoundRows} from './release-round-cycle.mjs';
import {publishedCorpus} from './import-tasks.mjs';
import {createContentLoader} from './content-source-loader.mjs';
const json=f=>JSON.parse(readFileSync(f,'utf8'));
test('round cycle independently checks numeric models and narrowly reviewed editorial keys, excludes wrong keys',()=>{
 const rows=roundCycleRows();assert.equal(checkRoundRows(rows).verified,rows.length);
 assert.ok(rows.length>0);assert.ok(rows.every(r=>r.task.level!=='profile'));
 for(const family of ['inflection-context-review','spreadsheet-one-pair-sum','quadratic-greater-root']){
  const changed=structuredClone(rows.find(r=>r.family===family));changed.task.answerDisplay='wrong';assert.throws(()=>checkRoundRows([changed]));
 }
});
test('historical round receipts retain verified fingerprints while their published IDs stay retired',()=>{
 const r=json('docs/round-cycle-release.json'),before=json('docs/round-cycle-before.json'),rows=roundCycleRows(),byId=new Map(rows.map(r=>[r.task.id,r])),tasks=publishedCorpus(),l=createContentLoader();
 assert.equal(r.approvedIds.length,1036);assert.deepEqual(r.counts,{found:1373,rightsAllowed:1036,staged:1036,duplicates:337,rejected:0,review:0});
 assert.equal(r.after.length,10);assert.ok(r.after.every(d=>d.tasks>before.find(b=>b.id===d.id).tasks));
 const historical=new Map(json('docs/round-cycle-verification.json').records.map(r=>[r.id,r]));
 for(const id of r.approvedIds){assert.equal(tasks.some(t=>t.id===id),false);assert.equal(l('src/lib/retired-task-ids.ts').isRetiredTaskId(id),true);assert.ok(historical.has(id));if(byId.has(id)){assert.deepEqual(byId.get(id).proof,historical.get(id).proof);assert.deepEqual(byId.get(id).triple,historical.get(id).triple);}}
 const info=r.after.find(d=>d.id==='ege-informatics');assert.equal(before.find(d=>d.id===info.id).numbers.find(n=>n.number===9).count,0);assert.equal(info.numbers.find(n=>n.number===9).count,20);
});
test('retirement preserves authorized bodies and removes the inventoried source shards',()=>{
 assert.deepEqual(verifyRetiredBank(),{removed:6279,bundled:1816,lazy:4463,packagesRemoved:202,preserved:363});
});
