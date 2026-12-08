import type {LearningState} from "./learning-events";
export const repetitionHours=[24,72,168] as const;
export type RepetitionHours=typeof repetitionHours[number];
export function repetitionPeriod(state:LearningState){return state.repetitionHours??72;}
/** Only canonical successful answers/full self-assessments start a repetition window. */
export function lastSuccessfulSolution(state:LearningState,id:string):{timestamp:number|null;index:number}{
 let timestamp:number|null=null,index=-1;
 state.events.forEach((e,i)=>{
  if(e.taskId!==id||!(e.kind==="answer_checked"&&e.correct&&!e.skipped||e.kind==="self_assessed"&&e.score===e.maxScore))return;
  const t=Date.parse(e.createdAt);
  if(Number.isFinite(t)&&(timestamp===null||t>=timestamp)){timestamp=t;index=i;}
 });
 return {timestamp,index};
}
export function currentlySolved(state:LearningState,id:string,now=Date.now()){
 const {timestamp}=lastSuccessfulSolution(state,id);
 return timestamp!==null&&now<timestamp+repetitionPeriod(state)*3600000;
}
export function repetitionCycle(state:LearningState,id:string,now=Date.now()){
 const success=lastSuccessfulSolution(state,id);
 const expired=success.timestamp!==null&&!currentlySolved(state,id,now);
 const undated=success.timestamp===null&&Boolean(state.legacyRecords.find(r=>r.taskId===id&&r.correct));
 return {success,expired,undated,events:expired?state.events.slice(success.index+1):state.events};
}
