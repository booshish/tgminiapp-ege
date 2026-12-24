import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {publishedCorpus} from './import-tasks.mjs';
import {contentFingerprint} from './content-review-evidence.mjs';
import {createContentLoader} from './content-source-loader.mjs';
export function verifyRetiredBank(){
 const inventory=JSON.parse(readFileSync('docs/task-bank-removal-inventory-20261209.json','utf8'));
 const receipt=JSON.parse(readFileSync('docs/task-bank-retirement-receipt.json','utf8'));
 for(const row of receipt.retainedMaterials ?? [])assert.equal(createHash("sha256").update(readFileSync(row.file)).digest("hex"),row.sha256,row.file);
 const retired=new Set(inventory.proposedRetiredIds),bank=publishedCorpus(),ids=new Set(bank.map(t=>t.id));
 assert.equal(retired.size,6279);assert.equal(ids.size,bank.length);assert.equal(receipt.preserved.length,363);
 for(const row of receipt.preserved){assert.ok(ids.has(row.id));assert.equal(contentFingerprint(bank.find(t=>t.id===row.id)),row.sha256);}
 assert.ok(bank.every(t=>!retired.has(t.id)));
 const removed=inventory.shards.filter(s=>s.proposedRetired);assert.equal(removed.length,202);assert.equal(removed.reduce((n,s)=>n+s.records,0),4463);
 for(const s of removed)assert.equal(existsSync(s.file),false,s.file);
 assert.deepEqual(readdirSync('public/task-packages').filter(f=>f.endsWith('.json')).sort(),createContentLoader()('src/lib/task-package-index.ts').taskPackageIndex.map(p=>p.file).sort());
 const load=createContentLoader(),b=load('src/lib/tasks.ts'),a=load('src/lib/task-bank-availability.ts');
 assert.equal(b.practiceBank.length,0);assert.equal(a.taskBankAvailable,false);
 for(const n of [6,7,8,10])assert.equal(b.getPracticeTaskCount({examType:'ОГЭ',subjectId:'math',examNumber:n,publicOnly:true}),{6:130,7:80,8:70,10:83}[n]);
 for(const id of retired)assert.equal(a.isTaskAvailableToUser({id}),false);
 return {removed:6279,bundled:1816,lazy:4463,packagesRemoved:202,preserved:363};
}
