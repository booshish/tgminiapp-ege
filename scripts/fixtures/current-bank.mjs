import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
/** Load the real retained packages through the production async loader in an isolated module graph. */
export async function hydrateCurrentBank(load) {
  const previous = globalThis.fetch;
  globalThis.fetch = async url => new Response(readFileSync(new URL(`../../public${url}`, import.meta.url), 'utf8'));
  try {
    const index = load('src/lib/task-package-index.ts').taskPackageIndex;
    await load('src/lib/task-packages.ts').ensureTaskIds(index.flatMap(p => p.tasks.map(t => t.id)));
    const bank = load('src/lib/tasks.ts');
    assert.equal(bank.practiceBank.length, index.reduce((n,p) => n+p.tasks.length,0));
    return bank.practiceBank;
  } finally { globalThis.fetch = previous; }
}
/** Test-only historical scoring fixture. No retired conditions or answers are imported. */
export function syntheticTask(id='fixture-task', overrides={}) {
  return {id,topicId:'probability',prototypeId:'classical-probability',examType:['ОГЭ'],subjectId:'math',level:null,
    examNumber:10,examYear:2026,examVersionId:'oge-math-2026',part:1,difficulty:'standard',answerFormat:'number',
    source:{kind:'author',label:'Synthetic test only',revision:1},scoring:{status:'project-config',maxPrimaryScore:1},
    title:'Synthetic task',prompt:'SYNTHETIC TEST ONLY: divide four by five.',answerRule:{type:'number',value:'0.8'},answerDisplay:'0,8',solution:[{text:'Divide the two numbers.'}],
    publication:{id,provenance:{sourceIds:['tochka-project-original'],authorship:'project-original',sourceFiles:['scripts/fixtures/current-bank.mjs'],attribution:['Авторский материал проекта «Точка»']},validation:{status:'automated-reviewed',checkedAt:'2026-10-21',evidence:['scripts/fixtures/current-bank.mjs']},releaseStatus:'ready'},...overrides};
}
export function registerSynthetic(load, records) {
  const bank=load('src/lib/tasks.ts');
  bank.tasks.push(...records);bank.practiceBank.push(...records);
  return records;
}
export function completeMockBank(definitions, copies=5) {
  return definitions.flatMap(d=>d.numbers.flatMap(n=>Array.from({length:copies},(_,i)=>syntheticTask(`fixture-${d.id}-${n.number}-${i}`,{
    examType:[d.examType],level:d.level,subjectId:d.subjectId,examNumber:n.number,examYear:d.year,examVersionId:d.versionId,
    part:n.part,answerFormat:n.part===2?'extended':'number',answerRule:n.part===2?{type:'self'}:{type:'number',value:String(n.number+i)},
    answerDisplay:String(n.number+i),selfCheckNotes:n.part===2?['First criterion','Second criterion','Third criterion']:undefined,
    scoring:{status:'project-config',maxPrimaryScore:n.maxPrimaryScore},sharedConditionId:d.examType==='ОГЭ'&&n.number<=5?`fixture-group-${i}`:undefined,
    publication:syntheticTask(`fixture-${d.id}-${n.number}-${i}`).publication,
  }))));
}
