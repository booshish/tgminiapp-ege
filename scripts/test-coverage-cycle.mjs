import {seededGenerator} from './fixtures/seeded-generator.mjs';
import {verifyRetiredBank} from './verify-retired-bank.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyCoverageRows,coverageGapReport,releaseCoverageCycle} from './release-coverage-cycle.mjs';
import {publishedCorpus,structuralIssues} from './import-tasks.mjs';
import {createContentLoader} from './content-source-loader.mjs';
import {contentFingerprint} from './content-review-evidence.mjs';

const {buildCoverageRows}=await seededGenerator('release-coverage-cycle.mjs');
test('bounded coverage controls retain complete conditions, independent verifiers and no profile candidates',()=>{
 const rows=buildCoverageRows(),corpus=publishedCorpus();assert.equal(rows.length,70);
 assert.equal(new Set(rows.map(r=>r.task.id)).size,70);
 assert.ok(rows.every(r=>r.task.level!=="profile"&&r.task.publication.provenance.authorship==='project-original'));
 for(const row of rows)assert.deepEqual(structuralIssues(row.task,corpus),[],row.task.id);
 const qa=verifyCoverageRows(rows);assert.equal(qa.fileChecks.verified,6);assert.equal(qa.editorial,64);assert.equal(qa.externalExpertReviewed,0);
 for(const subject of ['chemistry','biology','social-studies','informatics']){
  const row=structuredClone(rows.find(r=>r.task.subjectId===subject));row.task.answerDisplay='99999';row.task.answerRule.value='99999';
  assert.throws(()=>verifyCoverageRows([row]));
 }
 const file=structuredClone(rows.find(r=>r.proof.kind==='process-file'));file.task.resources[0].content=file.task.resources[0].content.replace('duration_ms','wrong_column');
 assert.throws(()=>verifyCoverageRows([file]));
});

test('historical coverage release stays retired while authorized payloads and receipt invariants survive',()=>{
 const current=createContentLoader(),corpus=publishedCorpus();assert.equal(verifyRetiredBank().preserved,corpus.length-80);
 const report=JSON.parse(readFileSync('docs/coverage-cycle-release.json','utf8'));
 for(const id of report.approvedIds){assert.equal(corpus.some(t=>t.id===id),false);assert.equal(current('src/lib/retired-task-ids.ts').isRetiredTaskId(id),true);}
 assert.equal(report.profileAdded,0);assert.equal(report.stagingOnly,0);
});

test('retired coverage rows keep verified fingerprints and drafts without becoming lazy-load candidates',async()=>{
 const l=createContentLoader(),bank=l('src/lib/tasks.ts'),packages=l('src/lib/task-packages.ts'),practice=l('src/lib/practice.ts'),storage=l('src/lib/practice-storage.ts');
 const rows=buildCoverageRows(),receipt=JSON.parse(readFileSync('docs/coverage-cycle-verification.json','utf8'));
 const previous=globalThis.fetch,requests=[];
 globalThis.fetch=async url=>{requests.push(url);throw Error('Retired content must not fetch');};
 try{for(const {task:t} of rows){
  await packages.ensureTaskIds([t.id]);assert.equal(bank.practiceBank.some(v=>v.id===t.id),false);
  const oldId=t.id.replace('fixture-coverage-','coverage-20261029-');
  const historical={...t,id:oldId,publication:{...t.publication,id:oldId}};assert.equal(contentFingerprint(historical),receipt.records.find(r=>r.id===oldId).sha256);
  const selection=practice.normalizeCatalogSelection({exam:t.examType[0],subjectId:t.subjectId,level:t.level??undefined,mode:'number',examNumber:t.examNumber});
  const session=practice.createPracticeSession('coverage-draft',selection,t.id),draft={...practice.emptyTaskState(),answer:'неотправленный черновик'};
  const restored=storage.parseStoredPractice(storage.serializeStoredPractice({version:2,catalog:selection,activeId:session.id,sessions:{[session.id]:session},taskStates:{[t.id]:draft}}));
  assert.equal(restored.sessions[session.id].taskIds.includes(t.id),false);assert.deepEqual(restored.taskStates[t.id],draft);
 }}finally{globalThis.fetch=previous;}
 assert.deepEqual(requests,[]);assert.equal(coverageGapReport().length,9);
});

test('completed coverage checkpoint is read-only and cannot repeat the import',async()=>{
 const before=readFileSync('src/lib/task-package-index.ts','utf8');
 await assert.rejects(releaseCoverageCycle({checkOnly:true}),/Retired task cannot be imported/);
 assert.equal(readFileSync('src/lib/task-package-index.ts','utf8'),before);
});
