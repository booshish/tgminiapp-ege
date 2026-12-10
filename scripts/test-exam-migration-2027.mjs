import {completeMockBank} from './fixtures/current-bank.mjs';
import {verifyRetiredBank} from './verify-retired-bank.mjs';
import {publishedCorpus} from './import-tasks.mjs';
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createContentLoader, projectRoot } from "./content-source-loader.mjs";
import { examMigrationReport } from "./exam-migration-report.mjs";
const load=createContentLoader(),old=createContentLoader({revision:"bb955610022931b4210e8f133c0a17137813ae76"});
const source=load("src/lib/tasks.ts"),{getTaskView,getTaskOrigin}=load("src/lib/task-placement.ts");
const exams=load("src/lib/exams.ts"),engine=load("src/lib/mock-exam.ts");
const current=(level="profile",examType="ЕГЭ")=>exams.getExamDefinition({examType,subjectId:"math",level:examType==="ОГЭ"?null:level});
const start=Date.parse("2026-10-27T12:00:00Z");

test("all 30 active draft models: 825 consecutive slots, parts, formats, durations and exact primary totals",()=>{
  const report=examMigrationReport();assert.equal(report.directions.length,30);assert.equal(report.totals.positions,825);assert.equal(report.totals.officiallyChanged,6);
  assert.equal(report.totals.newlyHeld,0);assert.equal(report.newTasks,0);
  for(const d of report.directions){assert.ok(d.version.includes("2027-draft"));assert.ok(d.durationMinutes||d.sessions.length);assert.equal(d.status,"2027-draft-numbered-plan-reviewed-not-full-rubric-certification");}
  const p=current();assert.equal(p.numbers.length,20);assert.equal(p.maxPrimaryScore,33);assert.equal(p.durationMinutes,235);
  assert.deepEqual(p.numbers.map(n=>n.part),[...Array(13).fill(1),...Array(7).fill(2)]);
  assert.deepEqual(p.numbers.map(n=>n.maxPrimaryScore),[...Array(13).fill(1),2,3,2,2,3,4,4]);
});
test("retirement preserves exactly the authorized payloads and excludes former shards",()=>{
  assert.equal(verifyRetiredBank().preserved,363);
  assert.equal(source.practiceBank.length,0);
});
test("profile placement uses skills: extrema→9, functions→12; extended finance never masquerades as short №13",()=>{
  for(const t of source.tasks.filter(t=>t.level==="profile"&&t.examNumber!==null)){
    const view=getTaskView(t);assert.equal(view.id,t.id);assert.equal(view.prompt,t.prompt);assert.equal(getTaskOrigin(view).examNumber,t.examNumber);
    if(t.examNumber===12)assert.equal(view.examNumber,9,t.id);
    if(t.examNumber===11)assert.equal(view.examNumber,12,t.id);
    if(t.examNumber===16){assert.equal(view.examNumber,null);assert.equal(view.availability,"history-only");}
  }
  for(const number of [6,13,17])assert.equal(source.getPracticeTasks({examType:"ЕГЭ",level:"profile",examNumber:number}).length,0);
  assert.equal(source.getPracticeTasks({examType:"ЕГЭ",level:"profile"}).some(t=>t.availability==="history-only"),false);
});
test("base source families, not blind numbering: formulas→4, applied→2, fraction calculations→1",()=>{
  const cases=load("src/lib/content/base-bank.ts").baseGeneratorCases;
  for(const c of cases){const t=source.tasks.find(t=>t.id===c.taskId),view=getTaskView(t);
    if(t.examNumber===2)assert.equal(view.examNumber,4);
    if(t.examNumber===4||t.examNumber===1&&["signed-change","packages","time-units"].includes(c.family))assert.equal(view.examNumber,2);
    if(t.examNumber===1&&c.family==="fraction-product"){assert.equal(view.examNumber,1);assert.equal(view.activeTheoryTopicId,"ege-base-number-14");}
  }
});
test("XP/journal retain the original identity and deduplicate checks despite presentation renumbering",()=>{
  const {appendCheckedAnswer}=load("src/lib/learning-mutations.ts"),{emptyLearningState,parseLearningState}=load("src/lib/learning-events.ts");
  const {getTaskXPScoringRule}=load("src/lib/exam-scores.ts");
  for(const t of source.tasks.filter(t=>getTaskView(t).examNumber!==t.examNumber&&t.answerRule.type==="number").slice(0,25)){
    const view=getTaskView(t),id=`migration-${t.id}`;
    assert.deepEqual(getTaskXPScoringRule(view),getTaskXPScoringRule(t));
    const a=appendCheckedAnswer(emptyLearningState,t,t.answerRule.value,true,id,false,new Date(start).toISOString());
    const b=appendCheckedAnswer(emptyLearningState,view,t.answerRule.value,true,id,false,new Date(start).toISOString());
    assert.deepEqual(b,a);assert.equal(b.state.events[0].examNumber,t.examNumber);
    assert.equal(appendCheckedAnswer(b.state,view,t.answerRule.value,true,id).xpAwarded,0);
    assert.deepEqual(parseLearningState(JSON.stringify(b.state)),b.state);
  }
});
test("retired numbered drafts survive storage migration without reopening removed tasks",()=>{
  const storage=load('src/lib/practice-storage.ts'),p=load('src/lib/practice.ts');
  const placements=load('src/lib/content/placements-2027.ts').placements2027;
  for(const number of [6,12,16,19]){
    const entry=Object.entries(placements).find(([,v])=>v.sourceVersion==='ege-math-profile-2026'&&v.sourceNumber===number);assert.ok(entry);
    const [id]=entry,selection={exam:'ЕГЭ',subjectId:'math',level:'profile',mode:'number',examNumber:number};
    const draft={...p.emptyTaskState(),answer:'-',selfWork:'Сохранённое решение',selfDraftScore:1};
    const session={id:`saved-${number}`,selection,taskIds:[id],lastTaskId:id,lastPosition:0,states:{}};
    let saved={version:2,catalog:selection,sessions:{[session.id]:session},activeId:session.id,taskStates:{[id]:draft}};
    for(let i=0;i<3;i++){
      saved=storage.parseStoredPractice(storage.serializeStoredPractice(saved));
      assert.deepEqual(saved.taskStates[id],draft);assert.deepEqual(saved.sessions[session.id].taskIds,[]);
      assert.equal(p.findRecentPracticeSession(saved.sessions,selection),undefined);
    }
  }
});
test("historical 19-question attempt preserves IDs, deadline, answers and self-score after active migration",()=>{
  const d=exams.getLegacyExamDefinition({examType:"ЕГЭ",subjectId:"math",level:"profile"});
  const fixtureBank=completeMockBank([d]);
  let session=engine.createMockSession("historical-profile",d,fixtureBank,[],start,1);
  session=engine.updateMockAnswer(session,session.taskIds[0],"3",start+100);
  const restored=engine.parseMockState(JSON.stringify({version:1,activeId:session.id,sessions:[session]}),fixtureBank,exams.historicalExamDefinitions).sessions[0];
  assert.deepEqual(restored.taskIds,session.taskIds);assert.equal(restored.taskIds.length,19);assert.equal(restored.deadline,session.deadline);assert.deepEqual(restored.answers,session.answers);
  const finished=engine.finishMockSession(restored,fixtureBank,start+1000);
  const extended=fixtureBank.find(t=>t.id===finished.taskIds[15]);
  const graded=engine.setMockSelfScore({...finished,revealedTaskIds:[extended.id]},extended,1);
  const reloaded=engine.parseMockState(JSON.stringify({version:1,activeId:graded.id,sessions:[graded]}),fixtureBank,exams.historicalExamDefinitions).sessions[0];
  assert.deepEqual(reloaded.selfScores,graded.selfScores);assert.equal(reloaded.examVersionId,d.versionId);
});
test("incomplete live banks cannot start full variants; a full base fixture preserves duration and reload",()=>{
  const live=publishedCorpus();
  for(const d of [current('base'),current(),current(null,'ОГЭ')]){
    assert.equal(engine.getMockCoverage(d,live).canStart,false);assert.deepEqual(engine.getMockVariants(d,live),[]);
    assert.throws(()=>engine.createMockSession('incomplete',d,live,[],start));
  }
  const base=current('base'),fixtureBank=completeMockBank([base]);
  const variants=engine.getMockVariants(base,fixtureBank);assert.equal(variants.length,5);
  const session=engine.createMockSession('synthetic-base',base,fixtureBank,[],start,1);
  assert.equal(session.taskIds.length,21);assert.equal(session.durationMinutes,180);
  const restored=engine.parseMockState(JSON.stringify({version:1,activeId:session.id,sessions:[session]}),fixtureBank,exams.historicalExamDefinitions).sessions[0];assert.deepEqual(restored,session);
  let answered=session;for(const id of session.taskIds)answered=engine.updateMockAnswer(answered,id,fixtureBank.find(t=>t.id===id).answerDisplay,start+1);
  assert.equal(engine.mockScoreSummary(engine.finishMockSession(answered,fixtureBank,start+100),fixtureBank).total,21);
});
test("theory keeps bookmark/material IDs and bodies but moves number bindings; no fake random-variable article",()=>{
  const theory=load("src/lib/theory.ts"),prior=old("src/lib/theory.ts");
  assert.deepEqual(theory.allTheoryTopics,prior.allTheoryTopics);
  for(const [id,number]of [["ege-profile-number-12",9],["ege-profile-number-11",12],["ege-profile-number-19",20],["ege-base-number-2",4]]){
    const topic=theory.getTheoryTopic(id),raw=theory.allTheoryTopics.find(t=>t.id===id);assert.equal(topic.id,id);assert.ok(topic.examNumbers.includes(number));assert.deepEqual(topic.sections,raw.sections);assert.equal(topic.materialId,raw.materialId);
  }
  assert.equal(theory.getPublishedTheoryTopics().some(t=>t.level==="profile"&&t.examNumbers?.includes(6)),false);
});
test("retired finance bookmarks remain stored but cannot resolve or become practice candidates",()=>{
  const tools=load('src/lib/study-tools.ts');
  const placements=load('src/lib/content/placements-2027.ts').placements2027;
  const [id]=Object.entries(placements).find(([,v])=>v.sourceVersion==='ege-math-profile-2026'&&v.sourceNumber===16);
  const bookmark={key:`task:${id}`,kind:'task',itemId:id,examType:'ЕГЭ',createdAt:'2026-10-27T12:00:00.000Z'};
  const catalog={tasks:[],topics:[]};let state={version:2,bookmarks:[bookmark]};
  for(let i=0;i<3;i++){state=tools.parseStudyToolsState(JSON.stringify(state),catalog);assert.deepEqual(state.bookmarks,[bookmark]);assert.equal(tools.resolveBookmark(bookmark,catalog),undefined);}
  assert.equal(source.getPracticeTaskIds({examType:'ЕГЭ',subjectId:'math',level:'profile'}).includes(id),false);
});
test("new 2027 metadata is supported; unreviewed legacy IDs cannot bypass the crosswalk",()=>{
  const {getMetadataPlacement}=load("src/lib/task-placement.ts");
  assert.equal(getMetadataPlacement({id:"unreviewed-legacy",subjectId:"math",examNumber:16}).available,false);
  assert.deepEqual(getMetadataPlacement({id:"future-reviewed-2027",subjectId:"math",examNumber:6,examYear:2027,examVersionId:"ege-math-profile-2027-draft"}),{number:6,available:true});
});
test("lazy loading excludes removed directions and loads retained current-number packages once",async()=>{
 const fresh=createContentLoader(),bank=fresh('src/lib/tasks.ts'),packages=fresh('src/lib/task-packages.ts');
 const original=globalThis.fetch,requests=[];
 globalThis.fetch=async url=>{requests.push(String(url));return new Response(readFileSync(resolve(projectRoot,'public',String(url).replace(/^\//,'')),'utf8'));};
 try{
  await packages.ensureTaskPackages({examType:'ЕГЭ',subjectId:'informatics',examNumber:13});assert.deepEqual(requests,[]);
  const filter={examType:'ОГЭ',subjectId:'math',examNumber:10},count=bank.getPracticeTaskCount(filter);
  assert.equal(count,83);await packages.ensureTaskPackages(filter);
  assert.equal(bank.getPracticeTasks(filter).length,count);
  assert.ok(requests.length>0);assert.ok(requests.every(url=>url.includes('-n10-')));
  const fetched=requests.length;await packages.ensureTaskPackages(filter);assert.equal(requests.length,fetched);
 }finally{globalThis.fetch=original;}
});
