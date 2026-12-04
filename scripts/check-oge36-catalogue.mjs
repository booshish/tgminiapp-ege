import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/** Consistency checks, not a substitute for reading a source or solving a Task. */
export function checkCatalogue(catalogue){
  assert.equal(catalogue.schemaVersion,1);
  assert.equal(catalogue.variants.length,36);
  assert.deepEqual(catalogue.variants.map(v=>v.variant),Array.from({length:36},(_,i)=>i+1));
  assert.equal(catalogue.source.pdfPages,225);
  assert.equal(catalogue.source.uniqueSourcePages,222);
  assert.equal(catalogue.source.boundaries.length,3);
  catalogue.source.boundaries.forEach(b=>assert.ok(b.identical&&b.leftHash===b.rightHash));
  assert.deepEqual(catalogue.numbers.map(n=>n.number),Array.from({length:25},(_,i)=>i+1));
  const ids=new Set(),prototypes=new Map(catalogue.prototypes.map(p=>[p.id,p]));
  assert.equal(prototypes.size,catalogue.prototypes.length,'Duplicate prototype ID');
  for(const p of catalogue.prototypes){
    assert.equal(p.count,p.variants.length);
    assert.equal(new Set(p.variants).size,p.variants.length);
    for(const key of ['title','theme','subtheme','skill','mathModel','answerMethod'])assert.ok(typeof p[key]==='string'&&p[key].trim(),`${p.id}: missing ${key}`);
    for(const key of ['parameters','dependencies','constraints'])assert.ok(p[key]?.length,`${p.id}: missing ${key}`);
    assert.equal(p.difficulty.status,'editorial-estimate-not-official');
    assert.equal(p.generatorStatus,'not-created');
    if(p.answerShapes){
      assert.deepEqual(p.answerShapes.flatMap(s=>s.variants).sort((a,b)=>a-b),p.variants.toSorted((a,b)=>a-b),'Answer shapes must partition the source occurrences');
      for(const s of p.answerShapes)assert.equal(s.count,s.variants.length);
    }
    if(p.number===19){
      assert.equal(p.statementTopics.length,108);
      assert.equal(p.factFamilies.length,7);
      assert.deepEqual(p.statementTopics.map(s=>`${s.variant}:${s.statement}`),
        Array.from({length:36},(_,i)=>[1,2,3].map(n=>`${i+1}:${n}`)).flat());
      const familyIds=new Set(p.factFamilies.map(f=>f.id));
      for(const s of p.statementTopics)assert.ok(familyIds.has(s.topic),'Unknown factual topic');
      for(const f of p.factFamilies){
        const refs=p.statementTopics.filter(s=>s.topic===f.id);
        assert.equal(refs.length,f.statementCount);
        assert.deepEqual([...new Set(refs.map(s=>s.variant))],f.variants);
      }
    }
  }
  assert.equal(catalogue.occurrences.length,900);
  for(const o of catalogue.occurrences){
    assert.ok(!ids.has(o.id),'Duplicate occurrence ID');ids.add(o.id);
    assert.equal(o.id,`oge36-v${o.variant}-n${o.number}`);
    assert.ok(o.variant>=1&&o.variant<=36&&o.number>=1&&o.number<=25);
    if(o.prototypeId){const p=prototypes.get(o.prototypeId);assert.ok(p&&p.number===o.number&&p.variants.includes(o.variant),'Orphan or incompatible prototype reference');}
    else assert.equal(o.status,'needs-source-review','Unclassified occurrences must not look reviewed');
    assert.equal(o.sharedSetId,o.number<=5?`oge36-set-v${o.variant}`:null);
  }
  let reviewed=0;
  for(const n of catalogue.numbers){
    const assigned=catalogue.occurrences.filter(o=>o.number===n.number&&o.prototypeId);
    assert.deepEqual(assigned.map(o=>o.variant),n.reviewedVariants);
    if(n.status==='method-survey-complete'){
      assert.equal(assigned.length,36);
      assert.equal(n.prototypeCount,n.prototypeIds.length);
      assert.deepEqual(n.prototypeIds,catalogue.prototypes.filter(p=>p.number===n.number).map(p=>p.id));
      assert.deepEqual(catalogue.prototypes.filter(p=>p.number===n.number).flatMap(p=>p.variants).sort((a,b)=>a-b),Array.from({length:36},(_,i)=>i+1));
      reviewed++;
    }else{
      assert.equal(n.prototypeCount,null,'An unknown count is not zero');
      assert.equal(assigned.length,0);
    }
  }
  assert.equal(catalogue.coverage.reviewedNumbers,reviewed);
  assert.equal(catalogue.coverage.reviewedOccurrences,reviewed*36);
  assert.equal(catalogue.coverage.unresolvedOccurrences,900-reviewed*36);
  assert.equal(catalogue.coverage.fullyClassifiedAllNumbers,reviewed===25);
  assert.equal(catalogue.contexts.flatMap(c=>c.variants).length,36);
  assert.equal(new Set(catalogue.contexts.flatMap(c=>c.variants)).size,36);
  for(const c of catalogue.contexts){
    assert.equal(c.count,c.variants.length);
    assert.equal(c.status,'shared-model-and-all-five-slots-reviewed');
    assert.ok(c.jointValidation?.length>=2);
  }
  assert.equal(catalogue.linkedSets.length,36);
  assert.equal(new Set(catalogue.linkedSets.map(s=>s.id)).size,36);
  for(const v of catalogue.variants){
    assert.ok(v.sourcePages.length>=5);
    assert.ok(catalogue.contexts.some(c=>c.id===v.sharedContextId&&c.variants.includes(v.variant)));
    for(const page of v.sourcePages)assert.ok(page.part>=1&&page.part<=4&&page.pdfPage>0);
    const set=catalogue.linkedSets.find(s=>s.id===`oge36-set-v${v.variant}`);
    assert.ok(set&&set.variant===v.variant&&set.contextId===v.sharedContextId,'Incompatible shared condition');
    assert.deepEqual(set.occurrenceIds,Array.from({length:5},(_,i)=>`oge36-v${v.variant}-n${i+1}`),'Incomplete or foreign linked 1–5 set');
    for(const id of set.occurrenceIds)assert.ok(ids.has(id),'Orphan linked task');
  }
  assert.equal(catalogue.release.generationAllowed,reviewed===25);
  assert.equal(catalogue.release.existingBankPausePreserved,true);
  assert.equal(catalogue.release.generatedTasks,0);
  assert.equal(catalogue.release.importedTasks,0);
  assert.equal(catalogue.release.publishedTasks,0);
  return {variants:36,numbers:25,reviewedNumbers:reviewed,prototypes:prototypes.size,
    reviewedOccurrences:reviewed*36,pendingOccurrences:900-reviewed*36,readyForPilot:reviewed===25};
}

export function assertReadyForPilot(catalogue){
  const result=checkCatalogue(catalogue);
  assert.ok(result.readyForPilot,'Catalogue incomplete: no generation, import or publication of new tasks');
  assert.equal(catalogue.coverage.fullyClassifiedAllNumbers,true);
  assert.equal(catalogue.release.generationAllowed,true);
  return result;
}

if(process.argv[1]?.endsWith('check-oge36-catalogue.mjs')){
  const catalogue=JSON.parse(readFileSync('docs/oge36-prototypes.json','utf8'));
  console.log(JSON.stringify(checkCatalogue(catalogue)));
  if(process.argv.includes('--require-complete'))assertReadyForPilot(catalogue);
}
