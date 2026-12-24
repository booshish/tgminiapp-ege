import {verifyRetiredBank} from './verify-retired-bank.mjs';
import {registerSynthetic} from './fixtures/current-bank.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {createContentLoader,projectRoot} from './content-source-loader.mjs';
import {generateProfileBatch,profileFamilies} from './profile-math-generators.mjs';
import {verifyProfileRows,profileInventory,profilePrefix} from './release-profile-math.mjs';
import {publishedCorpus} from './import-tasks.mjs';
import {contentFingerprint} from './content-review-evidence.mjs';
import {generationAudit,planSubtypeGeneration} from './exam-generation-audit.mjs';

const read=file=>JSON.parse(readFileSync(resolve(projectRoot,file),'utf8'));
const release=read('docs/profile-math-release.json'),receipt=read('docs/profile-math-verification.json');
const rows=generateProfileBatch({control:true}),all=publishedCorpus(),tasks=all.filter(t=>t.id.startsWith(profilePrefix));
test('four controls for every profile family pass the independent verifier and match historical fingerprints',()=>{
  assert.equal(rows.length,164);assert.equal(profileFamilies.length,41);
  assert.equal(verifyProfileRows(rows).verified,164);
  for(const row of rows)assert.equal(contentFingerprint(row.task),receipt.records.find(r=>r.id===row.task.id).sha256);
  for(const [file,sha]of Object.entries(receipt.implementationSha256))assert.equal(createHash('sha256').update(readFileSync(resolve(projectRoot,file))).digest('hex'),sha,file);
});
test('control verifier rejects corrupted short keys and extended answers, rather than trusting generator flags',()=>{
  const short=structuredClone(rows.find(r=>r.task.examNumber===6));short.task.answerRule.value='999999';
  assert.throws(()=>verifyProfileRows([short]),/Independent QA failed/);
  const long=structuredClone(rows.find(r=>r.task.examNumber===17));long.task.answerDisplay='Wrong answer';
  assert.throws(()=>verifyProfileRows([long]),/Independent QA failed/);
  assert.throws(()=>generateProfileBatch({perFamily:0}));assert.throws(()=>generateProfileBatch({number:6,subtype:'loan'}));
});
test('historical importer receipt stays intact while all 2036 published profile IDs remain retired',()=>{
  assert.deepEqual(release.counts,{found:2840,rightsAllowed:2036,staged:2036,duplicates:804,rejected:0,review:0});
  assert.deepEqual(tasks,[]);assert.equal(release.stagingOnly,0);
  const retired=createContentLoader()('src/lib/retired-task-ids.ts');
  for(const id of release.approvedIds){assert.equal(all.some(t=>t.id===id),false);assert.equal(retired.isRetiredTaskId(id),true);}

});
test('all profile families retain valid control metadata while live profile coverage stays empty',()=>{
  const inventory=profileInventory(all);assert.equal(inventory.length,20);assert.ok(inventory.every(r=>r.count===0));
  const definition=createContentLoader()('src/lib/exams.ts').getExamDefinition({examType:'ЕГЭ',subjectId:'math',level:'profile'});
  assert.equal(new Set(rows.map(r=>r.proof.family)).size,41);
  for(const {task:t} of rows){const slot=definition.numbers.find(n=>n.number===t.examNumber);assert.ok(slot);assert.ok(t.solution.length>=2);assert.equal(t.scoring.maxPrimaryScore,slot.maxPrimaryScore);assert.equal(t.part,slot.part);assert.equal(t.answerFormat,slot.part===1?'number':'extended');}

});
test('retirement preserves authorized payloads and excludes inventoried historical shards',()=>{
  assert.equal(verifyRetiredBank().preserved,all.length-80);
});
test('exact READY subtype orders use the existing capability registry; unreviewed extended criteria cannot unlock mocks',()=>{
  const audit=generationAudit();
  assert.throws(()=>planSubtypeGeneration(audit,{modelId:'ege-math-profile',number:6,subtype:'two-point-variance',count:75}),/Content expansion paused/);
  assert.throws(()=>planSubtypeGeneration(audit,{modelId:'ege-math-profile',number:17,subtype:'quadratic-profit-optimization',count:75}));
  const l=createContentLoader(),definition=l('src/lib/exams.ts').getExamDefinition({examType:'ЕГЭ',subjectId:'math',level:'profile'}),mock=l('src/lib/mock-exam.ts');
  assert.deepEqual(mock.getMockCoverage(definition,all).missingNumbers,definition.numbers.map(n=>n.number));
  assert.equal(mock.getMockCoverage(definition,all).canStart,false);
});
test('paused profile selection fetches no retired content; isolated controls preserve drafts and XP deduplication',async()=>{
  const l=createContentLoader(),bank=l('src/lib/tasks.ts'),packages=l('src/lib/task-packages.ts');
  const sample=rows.find(r=>r.task.examNumber===6&&r.proof.family==='two-point-variance').task;
  const filter={examType:'ЕГЭ',subjectId:'math',level:'profile',examNumber:6},original=globalThis.fetch,requests=[];
  globalThis.fetch=async url=>{requests.push(url);throw Error('No profile content may load');};
  try{await packages.ensureTaskPackages(filter);assert.deepEqual(bank.getPracticeTaskIds(filter),[]);assert.deepEqual(requests,[]);}finally{globalThis.fetch=original;}
  // The control lives only in this test loader, so transaction mechanics remain exercised.
  registerSynthetic(l,[sample]);
  const le=l('src/lib/learning-events.ts'),mut=l('src/lib/learning-mutations.ts');
  const result=mut.appendCheckedAnswer(le.emptyLearningState,sample,sample.answerDisplay,true,'profile-control');
  assert.equal(result.state.events.length,1);assert.equal(result.xpAwarded,0);
  assert.equal(mut.appendCheckedAnswer(result.state,sample,sample.answerDisplay,true,'profile-control').xpAwarded,0);
  assert.deepEqual(le.parseLearningState(JSON.stringify(result.state)),result.state);
  const practice=l('src/lib/practice.ts'),storage=l('src/lib/practice-storage.ts'),selection={exam:'ЕГЭ',subjectId:'math',level:'profile',mode:'number',examNumber:6};
  const session=practice.createPracticeSession('control-draft',selection),draft={...practice.emptyTaskState(),answer:sample.answerDisplay};
  const restored=storage.parseStoredPractice(storage.serializeStoredPractice({version:2,catalog:selection,sessions:{[session.id]:session},activeId:session.id,taskStates:{[sample.id]:draft}}));
  assert.deepEqual(restored.sessions[session.id].taskIds,[]);assert.deepEqual(restored.taskStates[sample.id],draft);
});
