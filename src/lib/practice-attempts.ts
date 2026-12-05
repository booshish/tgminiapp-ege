import type { LearningState } from "./learning-events";
/** Attempts are derived from the canonical journal, never a screen/session counter. */
export function practiceAttemptStatus(state:LearningState,taskId:string){
  const answers=state.events.filter(e=>e.taskId===taskId&&e.kind==="answer_checked");
  const legacy=state.legacyRecords.find(r=>r.taskId===taskId);
  const self=state.events.filter(e=>e.taskId===taskId&&e.kind==="self_assessed");
  const correct=answers.some(e=>e.kind==="answer_checked"&&e.correct)||Boolean(legacy?.correct)||self.some(e=>e.kind==="self_assessed"&&e.score===e.maxScore);
  const skipped=answers.some(e=>e.kind==="answer_checked"&&e.skipped);
  const attempts=Math.max(answers.filter(e=>e.kind==="answer_checked"&&!e.skipped).length+self.filter(e=>e.kind==="self_assessed"&&e.practiceAttempt).length,legacy?.attempts??0);
  const historicalSelf=self.some(e=>e.kind==="self_assessed"&&!e.practiceAttempt);
  return {attempts,correct,skipped,closed:correct||skipped||attempts>=3||historicalSelf};
}
