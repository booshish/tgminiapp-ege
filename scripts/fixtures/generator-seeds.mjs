import {createContentLoader} from '../content-source-loader.mjs';
import {syntheticTask} from './current-bank.mjs';
const load=createContentLoader();
/** Synthetic metadata-only seeds for generators; conditions/keys are overwritten by the tested generator. */
export function generatorSeed(modelId,number,format='number'){
 const defs=load('src/lib/exams.ts').getExamDefinition;
 const modelIdParts=modelId.split('-'),examType=modelIdParts[0]==='oge'?'ОГЭ':'ЕГЭ';
 const subjectId=modelIdParts[1],level=subjectId==='math'&&examType==='ЕГЭ'?(modelIdParts[2]??'profile'):null;
 const d=defs({examType,subjectId,level}),slot=d.numbers.find(n=>n.number===number);
 return syntheticTask(`fixture-seed-${modelId}-${number}`,{examType:[examType],subjectId,level,examYear:d.year,examVersionId:d.versionId,
 examNumber:number,part:slot.part,answerFormat:format,topicId:`${d.id}-n${number}`,prototypeId:`${d.id}-n${number}-original`,
 provenance:load('src/lib/content/provenance.ts').originalProvenance('original-individual-task'),
 scoring:{status:'pending-official-verification',maxPrimaryScore:slot.maxPrimaryScore}});
}
