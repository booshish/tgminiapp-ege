import type { GameCheck,GameState } from "./gamification";
export const streakRestorePeriodMs=7*24*60*60*1000;
export type StreakRecovery={lossId:string;trustedAt:number};
export function streakProjection(checks:readonly GameCheck[],recoveries:readonly StreakRecovery[]=[]){
  let winStreak=0;const subjectStreaks:Record<string,number>={},seen=new Set<string>();
  for(const c of checks){
    if(seen.has(c.taskId))continue;seen.add(c.taskId);
    if(c.correct){winStreak++;subjectStreaks[c.subjectId]=(subjectStreaks[c.subjectId]??0)+1;}
    else if(!recoveries.some(r=>r.lossId===c.attemptId)){winStreak=0;subjectStreaks[c.subjectId]=0;}
  }
  return {winStreak,subjectStreaks};
}
export function restorationOffer(game:GameState){
  const index=game.checks.findLastIndex(c=>!c.correct);
  const loss=game.checks[index];
  if(!loss||loss.correct||game.streakRecoveries?.some(r=>r.lossId===loss.attemptId))return null;
  const before=streakProjection(game.checks.slice(0,index),game.streakRecoveries);
  return before.winStreak>0?{lossId:loss.attemptId,value:before.winStreak}:null;
}
export function restoreStreak(game:GameState,lossId:string,trustedAt:number):GameState{
  const offer=restorationOffer(game),previous=game.streakRecoveries??[];
  if(!offer||offer.lossId!==lossId||!Number.isSafeInteger(trustedAt)||trustedAt<=0||
    (previous.length&&trustedAt-previous.at(-1)!.trustedAt<streakRestorePeriodMs))throw Error("Восстановление доступно один раз в 7 суток. Эта потеря уже восстановлена или период ещё не прошёл.");
  return {...game,streakRecoveries:[...previous,{lossId,trustedAt}]};
}
export function parseStreakRecoveries(value:unknown,checks:GameCheck[]):StreakRecovery[]{
  if(!Array.isArray(value))return [];
  let recoveries:StreakRecovery[]=[];
  const candidates=new Map(value.filter(r=>r&&typeof r==="object").map(r=>[r.lossId,r]));
  for(let i=0;i<checks.length;i++){
    const r=candidates.get(checks[i].attemptId);
    if(r)try{recoveries=restoreStreak({version:2,checks:checks.slice(0,i+1),xpEvents:[],streakRecoveries:recoveries},r.lossId,r.trustedAt).streakRecoveries??[];}catch{/* Invalid/replayed recovery never grants credit. */}
  }
  return recoveries;
}
/** No Date.now/local-clock fallback. HTTPS same-origin response is the time authority. */
export async function trustedStreakTime(){
  let response:Response;
  try{response=await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH??""}/`,{method:"HEAD",cache:"no-store"});}
  catch{throw Error("Не удалось проверить серверное время. Подключитесь к интернету и повторите.");}
  const time=Date.parse(response.headers.get("date")??"");
  if(!response.ok||!Number.isSafeInteger(time))throw Error("Не удалось проверить серверное время. Подключитесь к интернету и повторите.");
  return time;
}
