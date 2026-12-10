import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createContentLoader } from "./content-source-loader.mjs";
import { createComponentLoader } from "./component-source-loader.mjs";
import { contentFingerprint, contentReviewIssues } from "./content-review-evidence.mjs";
import { verifyRetiredBank } from "./verify-retired-bank.mjs";
import { hydrateCurrentBank } from "./fixtures/current-bank.mjs";
import { assertRetiredRussian, assertSpellingSample, assertPassageSample, registerRussianFixture } from "./fixtures/russian-review.mjs";
import "./russian-pack2-review.mjs";
import "./russian-pack3-review.mjs";
import "./russian-pack4-review.mjs";

const load=createContentLoader();
const {russianTasks}=load("src/lib/content/russian-bank.ts");
const {russianModels}=load("src/lib/content/russian-model.ts");
const {checkTaskAnswer}=load("src/lib/tasks.ts");

test("retired Russian content stays absent; all OGE/EGE model slots and scores remain intact",()=>{
  assertRetiredRussian(load);
  assert.deepEqual(russianTasks,[]);
  assert.deepEqual(load("src/lib/content/russian-oge.ts").ogeRussianEntries,[]);
  assert.deepEqual(load("src/lib/content/russian-ege.ts").egeRussianEntries,[]);
  for(const exam of ["ОГЭ","ЕГЭ"]){
    const model=russianModels.find(item=>item.examType===exam);
    assert.equal(model.numbers.length,exam==="ОГЭ"?13:27);
    assert.equal(new Set(model.numbers.map(n=>n.number)).size,model.numbers.length);
    for(const slot of model.numbers){
      assert.deepEqual(load("src/lib/tasks.ts").getPracticeTaskIds({examType:exam,subjectId:"russian",examNumber:slot.number}),[]);
      if(slot.answerFormat==="extended")assert.ok(slot.pendingReason);
    }
  }
  assert.deepEqual([...new Set(russianModels[0].numbers.map(slot=>slot.part))],[1,2,3]);
  assert.equal(russianModels[0].numbers.reduce((sum,slot)=>sum+slot.maxPrimaryScore,0)+13,38);
  assert.equal(russianModels[1].numbers.reduce((sum,slot)=>sum+slot.maxPrimaryScore,0),50);
});

test("independent explicit keys accept valid language answers and reject changed answers",()=>{
  const samples=[
    {rule:{type:"text",value:"маяк",caseInsensitive:true},right:"МАЯК",wrong:"мост"},
    {rule:{type:"choices",value:"134",ordered:false},right:"431",wrong:"123"},
    {rule:{type:"choices",value:"21345",ordered:true},right:"21345",wrong:"12345"},
  ];
  for(const {rule,right,wrong} of samples){
    assert.equal(checkTaskAnswer(right,rule).correct,true);
    assert.equal(checkTaskAnswer(wrong,rule).correct,false);
  }
});

test("orthography row keys are recomputed from explicitly checked complete spellings",()=>{
  assertSpellingSample(checkTaskAnswer);
});

test("source-text references are bounded and lexical answers/position keys match the source",()=>{
  assertPassageSample(checkTaskAnswer);
});

test("choice grading is strict about format, unordered for selections and ordered for correspondence",()=>{
  assert.equal(checkTaskAnswer("531",{type:"choices",value:"135",ordered:false}).correct,true);
  for(const input of ["1135","1,3,5","1 3 5","0","1/3"]){assert.equal(checkTaskAnswer(input,{type:"choices",value:"135",ordered:false}).valid,false,input);}
  assert.equal(checkTaskAnswer("21345",{type:"choices",value:"12345",ordered:true}).correct,false);
  assert.equal(checkTaskAnswer("12345",{type:"choices",value:"12345",ordered:true}).correct,true);
  assert.equal(checkTaskAnswer("0,8",{type:"number",value:"4/5"}).correct,true);
});

test("OGE part two renders the ordinary answer screen and preserves checked answers after reload",()=>{
  const isolated=createContentLoader();
  const task=registerRussianFixture(isolated);
  const p=isolated("src/lib/practice.ts"),storage=isolated("src/lib/practice-storage.ts");
  const selection=p.normalizeCatalogSelection({exam:"ОГЭ",subjectId:"russian",mode:"number",examNumber:8});
  assert.equal(selection.part,2);
  const session={id:"russian-restore",selection,taskIds:[task.id],lastPosition:0,lastTaskId:task.id};
  const state={...p.emptyTaskState(),answer:"МАЯК",attempt:{id:"russian-check",correct:true}};
  const restored=storage.parseStoredPractice(storage.serializeStoredPractice({version:2,catalog:selection,activeId:session.id,sessions:{[session.id]:session},taskStates:{[task.id]:state}}));
  assert.equal(restored.taskStates[task.id].attempt.id,"russian-check");
  assert.equal(restored.taskStates[task.id].answer,"МАЯК");
  const {TaskScreen}=createComponentLoader()("src/components/task-screen.tsx");
  const html=renderToStaticMarkup(createElement(TaskScreen,{task,exam:"ОГЭ",examNumber:8,value:p.emptyTaskState(),onChange(){},onAnswer(){},onSolutionViewed(){},onNext(){},onPrevious(){},onBack(){},canNext:true,canPrevious:false}));
  assert.match(html,/id="task-answer"/);assert.doesNotMatch(html,/Твоё развёрнутое решение/);
  const {parseStudyRoute}=isolated("src/lib/navigation.ts");
  assert.equal(parseStudyRoute("#/catalog?exam=ОГЭ&subject=russian&part=3",0).invalidContext,false);
  assert.equal(parseStudyRoute("#/catalog?exam=ОГЭ&subject=math&part=3",0).invalidContext,true);
});

test("all retired sources stay absent and every protected authored payload remains byte-for-byte intact",async()=>{
  assert.deepEqual(verifyRetiredBank(),{removed:6279,bundled:1816,lazy:4463,packagesRemoved:202,preserved:363});
  const current=createContentLoader();const bank=await hydrateCurrentBank(current);
  assert.equal(bank.length,363);assert.ok(bank.every(t=>t.subjectId==="math"));
  assertRetiredRussian(current);
});

test("Russian review remains archived and a frozen test snapshot rejects changed conditions/answers",()=>{
  const manifest=JSON.parse(readFileSync(new URL("../docs/russian-content-review.json",import.meta.url),"utf8"));
  assert.equal(manifest.records.length,900);
  assert.deepEqual(contentReviewIssues({tasks:russianTasks,theoryTopics:[]},manifest),[]);
  const task=registerRussianFixture(createContentLoader());
  const frozen={...manifest,records:[{kind:"task",id:task.id,contentSha256:contentFingerprint(task),reviewScope:"expansion-automated-checks",evidence:task.publication.validation.evidence}]};
  assert.deepEqual(contentReviewIssues({tasks:[task],theoryTopics:[]},frozen),[]);
  for(const mutate of [t=>{t.answerRule.value="другой";},t=>{t.prompt+=" Изменение.";}]){
    const changed=structuredClone(task);mutate(changed);
    assert.ok(contentReviewIssues({tasks:[changed],theoryTopics:[]},frozen).includes(`stale content review: task:${task.id}`));
  }
});
