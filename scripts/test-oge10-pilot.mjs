import test from 'node:test';
import {batchTasks} from './oge10-author-batch.mjs';
const batchIds=batchTasks().map(t=>t.id),visibleIds=[...oge10PilotIds,...batchIds];
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {oge10Tasks,verifyOge10} from './release-oge10-pilot.mjs';
import {oge10PilotIds} from './original-oge10-pilot.mjs';
import {publishedCorpus,structuralIssues} from './import-tasks.mjs';
import {contentFingerprint} from './content-review-evidence.mjs';
import {createContentLoader} from './content-source-loader.mjs';

test('three user-approved original tasks have exact payloads, independent keys, current model and unchanged answer formats',()=>{
  const expected=oge10Tasks(),corpus=publishedCorpus();
  const checks=verifyOge10(expected);
  assert.deepEqual(checks.map(r=>r.exact),['3/8','37/100','7/20']);
  const review=JSON.parse(readFileSync('docs/oge10-pilot-review.json','utf8')).reviews;
  const load=createContentLoader(),{checkTaskAnswer}=load('src/lib/tasks.ts');
  for(const task of expected){
    assert.deepEqual(corpus.find(t=>t.id===task.id),task);
    assert.deepEqual(structuralIssues(task,corpus),[]);
    assert.equal(task.editorialPrototypeId,'oge36-n10-count-ratio');
    assert.equal(review.find(r=>r.id===task.id).sha256,contentFingerprint(task));
    for(const answer of [task.answerRule.value,task.answerDisplay,checks.find(c=>c.id===task.id).exact])assert.equal(checkTaskAnswer(answer,task.answerRule).correct,true);
    assert.equal(checkTaskAnswer('0.5',task.answerRule).correct,false);
  }
  const wrong=structuredClone(expected);wrong[0].answerRule.value='0.5';assert.throws(()=>verifyOge10(wrong));
});

test('public practice and taxonomy retain the pilot alongside the new eighty, while internal bank and saved IDs remain intact',async()=>{
  const load=createContentLoader(),bank=load('src/lib/tasks.ts'),availability=load('src/lib/task-bank-availability.ts');
  const filter={examType:'ОГЭ',subjectId:'math',examNumber:10,publicOnly:true};
  assert.equal(availability.taskBankAvailable,false);
  assert.deepEqual(bank.getPracticeTaskIds(filter),visibleIds);
  assert.equal(bank.getPracticeTaskCount({...filter,examNumber:9}),0);
  assert.equal(bank.getPracticeTaskCount({...filter,examType:'ЕГЭ',level:'profile'}),0);
  const options=load('src/lib/task-taxonomy.ts').getNumberTaxonomyOptions(filter);
  assert.equal(options.total,83);assert.equal(options.matching,83);
  assert.equal(options.subtypes.find(s=>s.id==="math-subtype-oge-10-not-red-ball").count,3);
  assert.equal(bank.getPracticeTaskCount({...filter,subtypeId:"math-subtype-oge-10-not-red-ball"}),3);
  assert.equal(bank.getPracticeTaskCount({...filter,sourceCategoryId:'fipi-demo'}),0);
  assert.equal(availability.taskBankViewBlocked('tasks',undefined,'probability-balls'),true);
  assert.equal(availability.taskBankViewBlocked('tasks',undefined,oge10PilotIds[0]),false);
  assert.ok(bank.practiceBank.some(t=>t.id==='probability-balls'));
  const originalFetch=globalThis.fetch,requests=[];
  try{
    globalThis.fetch=async url=>{requests.push(url);return new Response(readFileSync(`public${url}`,'utf8'));};
    await load('src/lib/task-packages.ts').ensureTaskPackages(filter);
    assert.equal(requests.length,2);
    assert.deepEqual(new Set(bank.getPracticeTasks(filter).map(t=>t.id)),new Set([...oge10PilotIds,...batchIds]));
    assert.ok(bank.getPracticeTaskIds({...filter,publicOnly:false}).length>3);
  }finally{globalThis.fetch=originalFetch;}
});

test('old immutable shards, task fingerprints and profile count match the pre-pilot receipt',()=>{
  const receipt=JSON.parse(readFileSync('docs/oge10-pilot-release.json','utf8'));
  for(const shard of receipt.retainedShards){
    assert.equal(createHash('sha256').update(readFileSync(`public/task-packages/${shard.file}`)).digest('hex'),shard.sha256);
  }
  const retained=publishedCorpus().filter(t=>!oge10PilotIds.includes(t.id)&&!batchIds.includes(t.id)&&!/^oge-math-oge36-n[678]-/.test(t.id));
  const digest=createHash('sha256').update(JSON.stringify(retained.map(t=>[t.id,contentFingerprint(t)]).sort((a,b)=>a[0].localeCompare(b[0])))).digest('hex');
  assert.equal(digest,receipt.retainedTasksDigest);
  const view=createContentLoader()('src/lib/task-placement.ts').getTaskView;
  assert.equal(retained.map(view).filter(t=>t.subjectId==='math'&&t.examType[0]==='ЕГЭ'&&t.level==='profile'&&t.availability!=='history-only'&&t.examNumber).length,receipt.profileCount);
  assert.equal(receipt.profileCount,3603);
});
