import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {oge10Pilot,oge10PilotIds} from './original-oge10-pilot.mjs';
import {createContentLoader} from './content-source-loader.mjs';
import {contentFingerprint} from './content-review-evidence.mjs';
import {assertReadyForPilot} from './check-oge36-catalogue.mjs';
import {releasePilot} from './release-task-pilot.mjs';

export function oge10Tasks(){
  assertReadyForPilot(JSON.parse(readFileSync('docs/oge36-prototypes.json','utf8')));
  const load=createContentLoader(),definition=load('src/lib/exams.ts').getExamDefinition({examType:'ОГЭ',subjectId:'math'});
  const slot=definition.numbers.find(n=>n.number===10);
  assert.equal(definition.versionId,'oge-math-2027-draft');assert.equal(slot.practiceAnswerFormat,'number');
  return oge10Pilot.map((row,i)=>({id:oge10PilotIds[i],subjectId:'math',examType:['ОГЭ'],level:null,
    examVersionId:definition.versionId,examYear:definition.year,examNumber:10,part:slot.part,
    topicId:'oge-math-n10',prototypeId:'oge-math-n10-original',editorialPrototypeId:'oge36-n10-count-ratio',
    title:row.title,prompt:row.prompt,answerDisplay:row.display,answerRule:{type:'number',value:row.answer},solution:row.solution,
    difficulty:'standard',answerFormat:'number',source:{kind:'author',label:'Авторское задание «Точки»',revision:1},
    scoring:{status:'pending-official-verification',maxPrimaryScore:slot.maxPrimaryScore},
    provenance:load('src/lib/content/provenance.ts').originalProvenance('original-individual-task'),
    publication:{id:oge10PilotIds[i],releaseStatus:'ready',
      provenance:{sourceIds:['tochka-project-original'],authorship:'project-original',sourceFiles:['scripts/original-oge10-pilot.mjs'],attribution:['Авторский материал проекта «Точка»'],structuralReferenceIds:['fipi-oge-structure']},
      validation:{status:'automated-reviewed',checkedAt:'2026-12-05',evidence:['scripts/verify-oge10-pilot.py','docs/oge10-pilot-verification.json']}}}));
}
export function verifyOge10(tasks){
  const result=spawnSync('python',['scripts/verify-oge10-pilot.py'],{input:JSON.stringify(tasks),encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);return JSON.parse(result.stdout);
}
export async function releaseOge10(){
  const tasks=oge10Tasks(),checks=verifyOge10(tasks);
  writeFileSync('docs/oge10-pilot-verification.json',JSON.stringify({date:'2026-12-05',cataloguePrototypeId:'oge36-n10-count-ratio',
    records:tasks.map((task,i)=>({...checks[i],sha256:contentFingerprint(task),family:'oge-10-not-red-ball',triple:['Вероятность','Случайные события','Равновозможные исходы']}))},null,2)+'\n');
  return releasePilot({tasks,batchId:'oge10-count-ratio-20261205',reviewFile:'docs/oge10-pilot-review.json',reviewedAt:'2026-12-05',
    evidence:['scripts/verify-oge10-pilot.py','docs/oge10-pilot-verification.json']});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await releaseOge10();
