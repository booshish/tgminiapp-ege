import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {syntheticTask, registerSynthetic} from './current-bank.mjs';

// Deliberately tiny, test-only language samples. No retired task payload is loaded.
export const letterSample = {mask:'Л(1)са н(2)сёт в(3)тку.', filled:'Лиса несёт ветку.', letter:'Е', answer:'23'};
export const accentSample = {
  candidates:['звонИт','катАлог','тОрты','красИвее','бАловать'],
  normative:['звонИт','каталОг','тОрты','красИвее','баловАть'], answer:'134',
};
export const spellingSample = {
  rows:[[['л_сник','лесник'],['з_мля','земля']],[['тр_ва','трава'],['м_ря','моря']],
    [['гр_за','гроза'],['в_да','вода']],[['з_ма','зима'],['л_са','лиса']],[['к_ра','кора'],['с_ды','сады']]],
  answer:'134',
};
export const passageSample = {
  id:'fixture-russian-passage',
  sentences:['На площадке школьники установили три картонные башни.',
    'Самую высокую башню назвали маяк, а возле неё разместили маленький мост.',
    'Во время игры посетители объясняли расположение построек, не показывая на них рукой.',
    'После игры участники записали названия построек в тетрадь.'],
  references:[2], answer:'маяк',
};
export function russianFixture(id='fixture-russian-answer') {
  return syntheticTask(id,{subjectId:'russian',topicId:'oge-russian-n8',prototypeId:'fixture-russian-word',
    examNumber:8,examYear:2027,examVersionId:'oge-russian-2027-draft',part:2,
    title:'Тестовый ответ словом',prompt:'Только тест: запишите слово «маяк».',
    answerFormat:'text',answerRule:{type:'text',value:'маяк',caseInsensitive:true},answerDisplay:'маяк',
    solution:[{text:'В условии явно указано слово «маяк».'}]});
}
export function assertLetterSample(checkTaskAnswer, marker='') {
  const mask=marker?letterSample.mask.replace(/\((\d)\)/g,'($1)..'):letterSample.mask;
  const chunks=mask.split(marker?/\((\d)\)\.\./:/\((\d)\)/), numbers=[];
  let pattern='^';
  for(let i=0;i<chunks.length;i++) {
    if(i%2){numbers.push(chunks[i]);pattern+='(.)';}
    else pattern+=chunks[i].replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  }
  const match=letterSample.filled.match(new RegExp(pattern+'$'));assert.ok(match);
  const answer=numbers.filter((_,i)=>match[i+1].toLocaleUpperCase('ru')===letterSample.letter).join('');
  assert.equal(answer,letterSample.answer);
  const rule={type:'choices',value:answer,ordered:false};
  assert.equal(checkTaskAnswer('32',rule).correct,true);
  assert.equal(checkTaskAnswer('123',rule).correct,false);
}
export function assertAccentSample(checkTaskAnswer) {
  const norms=new Map(accentSample.normative.map(w=>[w.toLocaleLowerCase('ru'),w]));
  const answer=accentSample.candidates.flatMap((w,i)=>w===norms.get(w.toLocaleLowerCase('ru'))?[i+1]:[]).join('');
  assert.equal(answer,accentSample.answer);
  assert.equal(checkTaskAnswer(answer,{type:'choices',value:'134',ordered:false}).correct,true);
  assert.equal(checkTaskAnswer('12345',{type:'choices',value:'134',ordered:false}).correct,false);
}
export function assertSpellingSample(checkTaskAnswer) {
  const rows=spellingSample.rows.map(row=>{
    assert.equal(new Set(row.map(([,word])=>word)).size,row.length);
    return row.map(([mask,word])=>{
      assert.equal(mask.split('_').length,2);
      assert.equal(word.length,mask.length);
      const hole=mask.indexOf('_');assert.equal(mask.replace('_',word[hole]),word);
      return word[hole];
    });
  });
  const answer=rows.flatMap((letters,i)=>new Set(letters).size===1?[i+1]:[]).join('');
  assert.equal(answer,spellingSample.answer);
  assert.equal(checkTaskAnswer(answer,{type:'choices',value:'134',ordered:false}).correct,true);
  assert.equal(checkTaskAnswer('2',{type:'choices',value:'134',ordered:false}).correct,false);
}
export function assertPassageSample(checkTaskAnswer) {
  const p=passageSample;assert.ok(p.sentences.length>=4);
  for(const n of p.references)assert.ok(n>=1&&n<=p.sentences.length);
  const words=p.references.map(n=>p.sentences[n-1]).join(' ').toLocaleLowerCase('ru').replace(/[^а-яё]/g,'');
  assert.ok(words.includes(p.answer));
  assert.equal(checkTaskAnswer('МАЯК',{type:'text',value:p.answer,caseInsensitive:true}).correct,true);
  const prompt='Когда стемнело(1) на площадке включили свет(2) и все вернулись в зал.';
  const markers=[...prompt.matchAll(/\((\d)\)/g)].map(m=>m[1]);
  assert.equal(new Set(markers).size,markers.length);
  assert.ok([... '1'].every(d=>markers.includes(d)));
  assert.equal(checkTaskAnswer('1',{type:'choices',value:'1',ordered:false}).correct,true);
  assert.equal(checkTaskAnswer('2',{type:'choices',value:'1',ordered:false}).correct,false);
}
export function assertRetiredRussian(load,pack) {
  const inventory=JSON.parse(readFileSync(new URL('../../docs/task-bank-removal-inventory-20261209.json',import.meta.url),'utf8'));
  const ids=inventory.proposedRetiredIds.filter(id=>/^(oge|ege)-russian-/.test(id));
  assert.equal(ids.length,900);
  const target=pack?ids.filter(id=>id.includes(`-p${pack}-`)):ids;
  assert.equal(target.length,pack===2||pack===3?266:pack===4?272:900);
  const bank=load('src/lib/tasks.ts');
  const index=load('src/lib/task-package-index.ts').taskPackageIndex;
  const runtimeIds=new Set([...bank.tasks,...bank.practiceBank,...index.flatMap(p=>p.tasks)].map(t=>t.id));
  for(const id of target)assert.ok(!runtimeIds.has(id),id);
  for(const examType of ['ОГЭ','ЕГЭ'])assert.deepEqual(bank.getPracticeTaskIds({examType,subjectId:'russian'}),[]);
  return target;
}
// Raw supported v1/v2 storage shapes, rather than evaluating an entire retired
// source graph, prove that inactive sessions cannot resurrect removed tasks.
export function assertRetiredRussianStorage(load,version,pack) {
  const id=assertRetiredRussian(load,pack).find(id=>id.includes('-n8-'));assert.ok(id);
  const p=load('src/lib/practice.ts'),s=load('src/lib/practice-storage.ts');
  const catalog=p.normalizeCatalogSelection({exam:'ОГЭ',subjectId:'russian',mode:'number',examNumber:8});
  const state={...p.emptyTaskState(),answer:'исторический черновик',attempt:{id:'russian-archived-attempt',correct:false},solutionViewed:true};
  const session={id:'russian-archive',selection:catalog,taskIds:[id],lastTaskId:id,lastPosition:0,states:{[id]:state}};
  let raw=JSON.stringify({version,catalog,sessions:{[session.id]:session},activeId:session.id,...(version===2?{taskStates:{[id]:state}}:{})});
  for(let n=0;n<3;n++){
    const saved=s.parseStoredPractice(raw);
    assert.deepEqual(saved.taskStates[id],state);
    assert.deepEqual(saved.sessions[session.id].taskIds,[]);
    assert.equal(saved.sessions[session.id].lastTaskId,undefined);
    raw=s.serializeStoredPractice(saved);
  }
}
export function registerRussianFixture(load) {
  const task=russianFixture();registerSynthetic(load,[task]);return task;
}
