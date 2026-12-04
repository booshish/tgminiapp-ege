import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/** Consistency checks, not a substitute for reading a source or solving a Task. */
export function checkCatalogue(catalogue){
  assert.equal(catalogue.schemaVersion,1);
  assert.equal(catalogue.variants.length,36);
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
    for(const key of ['title','skill','mathModel','answerMethod'])assert.ok(typeof p[key]==='string'&&p[key].trim(),`${p.id}: missing ${key}`);
    for(const key of ['parameters','dependencies','constraints'])assert.ok(p[key]?.length,`${p.id}: missing ${key}`);
    assert.equal(p.difficulty.status,'editorial-estimate-not-official');
    assert.equal(p.generatorStatus,'not-created-catalogue-incomplete');
  }
  assert.equal(catalogue.occurrences.length,900);
  for(const o of catalogue.occurrences){
    assert.ok(!ids.has(o.id),'Duplicate occurrence ID');ids.add(o.id);
    assert.equal(o.id,`oge36-v${o.variant}-n${o.number}`);
    assert.ok(o.variant>=1&&o.variant<=36&&o.number>=1&&o.number<=25);
    if(o.prototypeId){const p=prototypes.get(o.prototypeId);assert.ok(p&&p.number===o.number&&p.variants.includes(o.variant),'Orphan or incompatible prototype reference');}
    else assert.equal(o.status,'needs-source-review','Unclassified occurrences must not look reviewed');
  }
  let reviewed=0;
  for(const n of catalogue.numbers){
    const assigned=catalogue.occurrences.filter(o=>o.number===n.number&&o.prototypeId);
    assert.deepEqual(assigned.map(o=>o.variant),n.reviewedVariants);
    if(n.status==='method-survey-complete'){
      assert.equal(assigned.length,36);
      assert.equal(n.prototypeCount,n.prototypeIds.length);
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
  assert.equal(catalogue.contexts.flatMap(c=>c.variants).length,36);
  assert.equal(new Set(catalogue.contexts.flatMap(c=>c.variants)).size,36);
  for(const v of catalogue.variants){
    assert.ok(v.sourcePages.length>=5);
    assert.ok(catalogue.contexts.some(c=>c.id===v.sharedContextId&&c.variants.includes(v.variant)));
    for(const page of v.sourcePages)assert.ok(page.part>=1&&page.part<=4&&page.pdfPage>0);
  }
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
  return result;
}

if(process.argv[1]?.endsWith('check-oge36-catalogue.mjs')){
  const catalogue=JSON.parse(readFileSync('docs/oge36-prototypes.json','utf8'));
  console.log(JSON.stringify(checkCatalogue(catalogue)));
  if(process.argv.includes('--require-complete'))assertReadyForPilot(catalogue);
}
