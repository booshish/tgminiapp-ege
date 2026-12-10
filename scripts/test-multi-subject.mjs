import {seededGenerator} from './fixtures/seeded-generator.mjs';
import {generatorSeed} from './fixtures/generator-seeds.mjs';
import {registerSynthetic} from './fixtures/current-bank.mjs';
import {rows} from './multi-subject-originals.mjs';
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { subjectInventory } from "./release-multi-subject.mjs";
import { structuralIssues } from "./import-tasks.mjs";
import { createContentLoader } from "./content-source-loader.mjs";


const fixtureModels=rows.map(([model,n,,,,,extras])=>generatorSeed(model,n,extras?.ruleType?'text':'number'));
const {buildMultiSubjectTasks:buildSeeded}=await seededGenerator('release-multi-subject.mjs',fixtureModels);
const buildFixture=()=>buildSeeded();

test("all 30 offered subject/exam/level pairs inventoried, eight supported batches have five reviewed items each",()=>{
  const tasks=buildFixture(), inventory=subjectInventory(tasks);
  assert.equal(tasks.length,40);assert.equal(inventory.length,30);
  assert.equal(inventory.filter(r=>r.newTasks===5).length,8);
  assert.equal(inventory.filter(r=>r.readiness==="blocked-no-reviewed-exam-model").length,0);
  assert.equal(inventory.filter(r=>r.readiness==="reviewed-model-other-batch").length,22);
  const {checkTaskAnswer}=createContentLoader()("src/lib/tasks.ts");
  for(const t of tasks){
    assert.deepEqual(structuralIssues(t,fixtureModels),["retired-task-id"]);
    assert.equal(checkTaskAnswer(t.answerDisplay,t.answerRule).correct,true);
    assert.equal(checkTaskAnswer(t.answerRule.type==="text"?"неверныйответ":"999999999",t.answerRule).correct,false);
  }
  assert.ok(tasks.some(t=>t.conditionLatex));assert.ok(tasks.some(t=>t.answerRule.type==="choices"));assert.ok(tasks.some(t=>t.answerRule.type==="text"));
});
test("retired 52-task pilot remains absent; retained public IDs and shard hashes stay unique",()=>{
  const load=createContentLoader(), {taskPackageIndex}=load("src/lib/task-package-index.ts");
  const all=taskPackageIndex.flatMap(p=>{
    const body=readFileSync(new URL(`../public/task-packages/${p.file}`,import.meta.url),"utf8");
    assert.equal(createHash("sha256").update(body).digest("hex"),p.sha256);
    const tasks=JSON.parse(body);assert.deepEqual(tasks.map(t=>t.id),p.tasks.map(t=>t.id));return tasks;
  });
  const frozen=all.filter(t=>t.id.startsWith("multi-subject-")||t.id.startsWith("oge-informatics-pilot-"));
  assert.equal(frozen.length,0);assert.equal(new Set(all.map(t=>t.id)).size,all.length);
  assert.equal(all.filter(t=>t.id.startsWith("oge-informatics-pilot-")).length,0);
  for(const t of buildFixture()){assert.equal(all.some(x=>x.id===t.id),false);assert.equal(load("src/lib/retired-task-ids.ts").isRetiredTaskId(t.id),true);}
});
test("OGE Russian short answers belong to part two, not extended scoring; answers and solution views survive reload",()=>{
  const load=createContentLoader();
  const tasks=buildFixture();registerSynthetic(load,tasks);
  const task=tasks.find(t=>t.subjectId==="russian"&&t.examType[0]==="ОГЭ");
  assert.equal(task.part,2);
  const {appendCheckedAnswer}=load("src/lib/learning-mutations.ts");
  const {emptyLearningState,parseLearningState}=load("src/lib/learning-events.ts");
  const checked=appendCheckedAnswer(emptyLearningState,task,task.answerDisplay,true,"multi-russian-check");
  const view={...checked.state.events[0],kind:"solution_viewed",id:"multi-view",attemptId:"multi-russian-check"};delete view.answer;delete view.correct;
  const restored=parseLearningState(JSON.stringify({...checked.state,events:[...checked.state.events,view]}));
  assert.equal(restored.events.length,2);assert.equal(restored.events[0].answerFormat,"short");assert.equal(restored.events[1].subjectId,"russian");
});
