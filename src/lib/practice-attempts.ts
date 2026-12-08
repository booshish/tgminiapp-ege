import type { LearningState } from "./learning-events";
import {repetitionCycle} from "./task-repetition";
/** Attempts are derived from the canonical journal, never a screen/session counter. */
export function practiceAttemptStatus(state:LearningState,taskId:string,now=Date.now()){
  const cycle=repetitionCycle(state,taskId,now);
  const events=cycle.events;
  const answers=events.filter(e=>e.taskId===taskId&&e.kind==="answer_checked");
  const legacy=cycle.expired||cycle.undated?undefined:state.legacyRecords.find(r=>r.taskId===taskId);
  const self=events.filter(e=>e.taskId===taskId&&e.kind==="self_assessed");
  const correct=answers.some(e=>e.kind==="answer_checked"&&e.correct)||Boolean(legacy?.correct)||self.some(e=>e.kind==="self_assessed"&&e.score===e.maxScore);
  const skipped=answers.some(e=>e.kind==="answer_checked"&&e.skipped);
  const attempts=Math.max(answers.filter(e=>e.kind==="answer_checked"&&!e.skipped).length+self.filter(e=>e.kind==="self_assessed"&&e.practiceAttempt).length,legacy?.attempts??0);
  const historicalSelf=self.some(e=>e.kind==="self_assessed"&&!e.practiceAttempt);
  return {attemptIds:events.filter(e=>e.taskId===taskId).map(e=>e.id),cycleStart:cycle.expired?cycle.success.index+1:cycle.undated?-1:0,attempts,correct,skipped,closed:correct||skipped||attempts>=3||historicalSelf};
}
