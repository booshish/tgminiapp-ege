import type {LearningState} from "./learning-events";
import {practiceAttemptStatus} from "./practice-attempts";
import {taskPackageIndex} from "./task-package-index";
import {getPracticeBankView} from "./tasks";
import {getMetadataPlacement} from "./task-placement";
import {isTaskAvailableToUser} from "./task-bank-availability";
/** Committed journal only: a draft or a client-side verdict is not an answer. */
export function answeredResults(state:LearningState){
 const results=new Map<string,{label:string;correct:boolean;skipped:boolean}>();
 for(const r of state.legacyRecords)if(r.attempts>0)results.set(r.taskId,{label:r.correct?"Верно":"Неверно",correct:r.correct,skipped:false});
 for(const e of state.events){
  if(e.kind==="answer_checked")results.set(e.taskId,{label:e.skipped?"Пропущено":e.correct?"Верно":"Неверно",correct:e.correct,skipped:Boolean(e.skipped)});
  if(e.kind==="self_assessed")results.set(e.taskId,{label:`Самопроверка: ${e.score} из ${e.maxScore}`,correct:e.score===e.maxScore,skipped:false});
 }
 for(const [id,result] of results){
  if(result.correct||result.skipped||practiceAttemptStatus(state,id).closed)continue;
  const previous=state.events.findLast(e=>e.taskId===id&&(e.kind==="answer_checked"&&e.correct||e.kind==="self_assessed"&&e.score===e.maxScore));
  if(previous)results.set(id,{label:previous.kind==="self_assessed"?`Самопроверка: ${previous.score} из ${previous.maxScore}`:"Верно",correct:true,skipped:false});
  else if(state.legacyRecords.some(r=>r.taskId===id&&r.correct))results.set(id,{label:"Верно",correct:true,skipped:false});
  else results.delete(id);
 }
 return results;
}
export function pendingPracticeIds(ids:readonly string[],state:LearningState,now=Date.now()){
 return ids.filter(id=>!practiceAttemptStatus(state,id,now).closed);
}
/** Metadata only; opening one item uses the existing lazy loader. */
export function answeredGroups(state:LearningState,exam?:string,subject?:string,rows=[...taskPackageIndex.flatMap(p=>p.tasks),...getPracticeBankView()]){
 const results=answeredResults(state);
 const metadata=new Map(rows.map(t=>[t.id,t]));
 const groups=new Map<string,{exam:string;subjectId:string;level:string|null;number:number|null;items:{id:string;label:string}[]}>();
 for(const [id,result] of results){
  const t=metadata.get(id);if(!t||!isTaskAvailableToUser(t)||exam&&t.examType[0]!==exam||subject&&t.subjectId!==subject)continue;
  const number=getMetadataPlacement(t).number,key=JSON.stringify([t.examType[0],t.subjectId,t.level,number]);
  const group=groups.get(key)??{exam:t.examType[0],subjectId:t.subjectId,level:t.level,number,items:[]};
  group.items.push({id,label:result.label});groups.set(key,group);
 }
 return [...groups.values()].sort((a,b)=>a.exam.localeCompare(b.exam)||a.subjectId.localeCompare(b.subjectId)||(a.level??'').localeCompare(b.level??'')||(a.number??999)-(b.number??999));
}

/** Resume within the saved ordering, never rewrite the saved history or drafts. */
export function nextUnfinishedTaskId(ids:readonly string[],state:LearningState,cursor?:string,now=Date.now()){
 const pending=new Set(pendingPracticeIds(ids,state,now));
 if(cursor&&pending.has(cursor))return cursor;
 const index=cursor?ids.indexOf(cursor):-1;
 return ids.slice(index+1).find(id=>pending.has(id))??ids.find(id=>pending.has(id));
}
