import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createContentLoader} from './content-source-loader.mjs';
import {publishedCorpus} from './import-tasks.mjs';
import {contentFingerprint} from './content-review-evidence.mjs';
import {refillRows} from './refill-priority-generators.mjs';
test('priority refill uses independently computed keys, exact classified fingerprints and original immutable IDs',()=>{
 const rows=refillRows(),r=JSON.parse(readFileSync('docs/priority-refill-release.json')),l=createContentLoader();
 const v=spawnSync('python',['scripts/verify-priority-refill.py'],{input:rows.map(JSON.stringify).join('\n')+'\n',encoding:'utf8'});assert.equal(v.status,0,v.stderr);assert.equal(JSON.parse(v.stdout).verified,rows.length);
 const tasks=publishedCorpus(),map=new Map(rows.map(r=>[r.task.id,r.task]));
 assert.equal(r.approvedIds.length,1171);
 const receipt=new Map(JSON.parse(readFileSync('docs/priority-refill-verification.json')).records.map(row=>[row.id,row]));
 for(const id of r.approvedIds){assert.equal(tasks.some(t=>t.id===id),false);assert.equal(l('src/lib/retired-task-ids.ts').isRetiredTaskId(id),true);assert.equal(contentFingerprint(map.get(id)),receipt.get(id).sha256);}
 for(const n of [4,5,11,13])assert.ok(r.stats.find(s=>s.exam==='ЕГЭ'&&s.number===n).added>=100);
 assert.deepEqual(new Set(tasks.map(t=>t.id)),new Set(l('src/lib/task-bank-availability.ts').availableTaskIds));
 const broken=structuredClone(rows[0]);broken.task.answerDisplay='-999';assert.notEqual(spawnSync('python',['scripts/verify-priority-refill.py'],{input:JSON.stringify(broken)+'\n',encoding:'utf8'}).status,0);
});
