import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkCatalogue,assertReadyForPilot} from './check-oge36-catalogue.mjs';
const catalogue=JSON.parse(readFileSync('docs/oge36-prototypes.json','utf8'));

test('all four scanned parts index 36 unique variants, with duplicated boundary pages counted once',()=>{
  assert.deepEqual(checkCatalogue(catalogue),{variants:36,numbers:25,reviewedNumbers:4,prototypes:46,reviewedOccurrences:144,pendingOccurrences:756,readyForPilot:false});
  const sourcePages=catalogue.variants.flatMap(v=>v.sourcePages.map(p=>p.sourcePage));
  assert.equal(new Set(sourcePages).size,sourcePages.length);
  assert.equal(catalogue.variants[35].sourcePages.at(-1).sourcePage,200);
});
test('partial catalogue cannot unlock generation by changing a summary flag',()=>{
  assert.throws(()=>assertReadyForPilot(catalogue),/incomplete/);
  const fake=structuredClone(catalogue);fake.coverage.fullyClassifiedAllNumbers=true;fake.release.generationAllowed=true;
  assert.throws(()=>assertReadyForPilot(fake),/incomplete/);
});
test('duplicate IDs, orphan references, missing model constraints and incomplete linked contexts fail',()=>{
  const mutate=f=>{const c=structuredClone(catalogue);f(c);assert.throws(()=>checkCatalogue(c));};
  mutate(c=>c.occurrences[1].id=c.occurrences[0].id);
  mutate(c=>c.occurrences.find(o=>o.prototypeId).prototypeId='missing-prototype');
  mutate(c=>c.prototypes[0].answerMethod='');
  mutate(c=>c.prototypes[0].dependencies=[]);
  mutate(c=>c.prototypes[0].variants.pop());
  mutate(c=>c.contexts[0].variants.pop());
  mutate(c=>c.variants[0].sharedContextId='wrong-shared-set');
});
test('nonstandard numerator answer requests and event-boundary assumptions stay explicit',()=>{
  const find=id=>catalogue.prototypes.find(p=>p.id.endsWith(id));
  assert.deepEqual(find('reduced-numerator').variants,[25,26]);
  assert.deepEqual(find('given-denominator-numerator').variants,[35,36]);
  assert.match(find('given-denominator-numerator').constraints.join(' '),/целого числителя/);
  assert.match(find('nested-events').constraints.join(' '),/атом|непрерывност/);
});
test('abstract model controls compare closed formulae against enumeration and inverse substitution, not copied book answers',()=>{
  for(let n=1;n<=40;n++){
    const spiral=Array.from({length:n},(_,i)=>2*(i+1)).reduce((a,b)=>a+b,0);
    assert.equal(spiral,n*(n+1));
    for(const d of [1,2,3]){
      const terms=Array.from({length:n},(_,i)=>7+i*d);
      assert.equal(terms.reduce((a,b)=>a+b,0),n*(14+(n-1)*d)/2);
    }
  }
  for(let sum=0;sum<=18;sum++){
    let pairs=0;for(let a=0;a<10;a++)for(let b=0;b<10;b++)pairs+=Number(a+b===sum);
    assert.equal(pairs,sum<=9?sum+1:19-sum);
  }
  for(const x of [3,8,12])for(const d of [2,5]){
    const quantity=120,delta=quantity/x-quantity/(x+d);
    const root=(-d+Math.sqrt(d*d+4*quantity*d/delta))/2;
    assert.ok(Math.abs(root-x)<1e-10);
  }
  for(const plateau of [1,3,7]){
    const a=2,d=3,r=4,M=a+r*d,C=17;
    const ramp=Array.from({length:r},(_,i)=>a+i*d);
    const total=[...ramp,...Array(plateau).fill(M),...ramp.toReversed()].reduce((a,b)=>a+b,0);
    assert.equal(total,2*r*(a+M-d)/2+plateau*M);
    assert.equal(Math.ceil(total/C),Math.floor((total+C-1)/C));
  }
});
