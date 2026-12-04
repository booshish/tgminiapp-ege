import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkCatalogue,assertReadyForPilot} from './check-oge36-catalogue.mjs';
import {renderCatalogueSummary} from './build-oge36-catalogue.mjs';
const catalogue=JSON.parse(readFileSync('docs/oge36-prototypes.json','utf8'));

test('all four scanned parts index 36 unique variants, with duplicated boundary pages counted once',()=>{
  assert.deepEqual(checkCatalogue(catalogue),{variants:36,numbers:25,reviewedNumbers:25,prototypes:311,reviewedOccurrences:900,pendingOccurrences:0,readyForPilot:true});
  const sourcePages=catalogue.variants.flatMap(v=>v.sourcePages.map(p=>p.sourcePage));
  assert.equal(new Set(sourcePages).size,sourcePages.length);
  assert.equal(catalogue.variants[35].sourcePages.at(-1).sourcePage,200);
});
test('human-readable catalogue is generated from the same complete prototype assignments',()=>{
  assert.equal(readFileSync('docs/oge36-prototypes.md','utf8'),renderCatalogueSummary(catalogue)+'\n');
});
test('completed catalogue gate permits pilot preparation only; losing source assignments cannot be masked by a summary flag',()=>{
  assert.equal(assertReadyForPilot(catalogue).readyForPilot,true);
  const fake=structuredClone(catalogue);fake.occurrences[0].prototypeId=null;
  fake.occurrences[0].status='needs-source-review';
  assert.throws(()=>assertReadyForPilot(fake));
  assert.equal(catalogue.release.generatedTasks,0);
  assert.equal(catalogue.release.publishedTasks,0);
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
  mutate(c=>c.linkedSets[0].occurrenceIds.pop());
  mutate(c=>c.linkedSets[0].occurrenceIds[4]='oge36-v2-n5');
  mutate(c=>c.occurrences[0].sharedSetId='oge36-set-v2');
  mutate(c=>c.contexts[0].jointValidation=[]);
  mutate(c=>c.prototypes.find(p=>p.number===19).answerShapes[0].variants.pop());
  mutate(c=>c.prototypes.find(p=>p.number===19).statementTopics.pop());
  mutate(c=>c.prototypes.find(p=>p.number===19).statementTopics[0].topic='unknown-fact');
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

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8*Math.max(1,Math.abs(expected)),`${actual} != ${expected}`);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const determinant=(a,b)=>a[0]*b[1]-a[1]*b[0];

test('linked 1–5 controls: overlapping paths, minimal packages, support endpoints, tyre units and sphere geometry',()=>{
  for(const [L,W,p] of [[11,8,1],[9,12,2],[13,10,1]]){
    let cells=0;
    for(let x=0;x<W;x++)for(let y=0;y<L;y++){
      // Independent raster union, counting intersections only once.
      if(y<p||(x>=2&&x<2+p)||(x>=W-2-p&&x<W-2))cells++;
    }
    assert.equal(cells,2*p*L+p*W-2*p*p);
    for(const capacity of [3,7,12]){
      const packs=Math.ceil(cells/capacity);
      assert.ok(packs*capacity>=cells&&(packs-1)*capacity<cells);
    }
  }
  for(const L of [0.2,3.5,8,11])for(const step of [0.4,1,2]){
    let supports=2;while(L/(supports-1)>step)supports++;
    assert.equal(supports,Math.ceil(L/step)+1);
  }
  for(const [width,profile,rim] of [[205,55,16],[235,45,18],[185,70,14]]){
    const side=width*profile/100,diameter=25.4*rim+2*side;
    near(diameter/2,rim*0.0254*1000/2+side);
  }
  for(const [d,h] of [[90,18],[112,24],[100,20]]){
    const R=((d/2)**2+h*h)/(2*h);
    near(Math.hypot(d/2,R-h),R);
    near(2*Math.PI*R*h,Math.PI*((d/2)**2+h*h));
  }
});

test('algebra controls preserve real-power branches, holes and reciprocal absolute-value domains',()=>{
  for(const x of [-4,-2,-1,-0.5,0,0.5,1,2,4]){
    for(const k of [-3,1,3]){
      assert.equal(x**8===(k-x)**4,x*x===Math.abs(k-x));
      assert.equal((x*x)**3===(k-x)**3,x*x===k-x);
    }
    if(x!==0)for(const a of [0.5,2]){
      if(Math.abs(x)!==1/a){
        near((a*Math.abs(x)-1)/(Math.abs(x)-a*x*x),-1/Math.abs(x));
      }else assert.equal(Math.abs(x)-a*x*x,0); // Excluded even if cancellation looks possible.
    }
  }
});

test('advanced circle controls compare tangent formulae with distances in independently constructed coordinates',()=>{
  for(const [a,b,h] of [[9,4,12],[8,2,5],[12,3,7]]){
    const A=a-b,B=-2*a*h,C=a*h*h-a*b*(a-b);
    const discriminant=B*B-4*A*C;
    for(const e of [(-B-Math.sqrt(discriminant))/(2*A),(-B+Math.sqrt(discriminant))/(2*A)]){
      const centre=[(a*a+e*e)/(2*a),e],radius=centre[0];
      near(distance(centre,[a,0]),radius);near(distance(centre,[b,h]),radius);
      near(Math.abs((a-b)*e-a*h)/Math.hypot(h,a-b),Math.sqrt(a*b));
    }
  }
  for(const [r,R] of [[2,5],[3,3],[7,4]]){
    const nx=(r-R)/(r+R),ny=Math.sqrt(1-nx*nx);
    const first=[r*nx,r*ny],second=[r+R+R*nx,R*ny];
    near(distance(first,[0,0]),r);near(distance(second,[r+R,0]),R);
    near(second[0]-first[0],4*r*R/(r+R));
  }
  for(const [m,n,alpha] of [[2,8,Math.PI/6],[3,12,Math.PI/4],[1,9,Math.PI/3]]){
    const x=(m+n)/2,z=(-x*Math.cos(alpha)+Math.sqrt(m*n))/Math.sin(alpha);
    const radius=distance([x,z],[m,0]);
    near(distance([x,z],[n,0]),radius);
    near(Math.abs(-x*Math.sin(alpha)+z*Math.cos(alpha)),radius);
    near(x*Math.cos(alpha)+z*Math.sin(alpha),Math.sqrt(m*n)); // Tangency on the ray, not its extension.
    near(radius,(m+n-2*Math.sqrt(m*n)*Math.cos(alpha))/(2*Math.sin(alpha)));
  }
});

test('advanced area controls compare Heron, incenter tangents and bisectors against coordinate constructions',()=>{
  for(const [a,b,u,h] of [[8,4,1,3],[10,3,-2,5],[9,6,4,7]]){
    const d1=Math.hypot(u+b,h),d2=Math.hypot(a-u,h),c=a+b,s=(d1+d2+c)/2;
    near(Math.sqrt(s*(s-d1)*(s-d2)*(s-c)),(a+b)*h/2);
  }
  for(const [d,s,r] of [[5,4,1],[10,7,3],[15,9,4]]){
    const x=Math.sqrt(d*d-s*s),h=s+r,A=s*s-r*r,B=-2*h*x*s,C=h*h*(x*x-r*r);
    const root=Math.sqrt(B*B-4*A*C);
    const bx=(-B-root)/(2*A),cx=(-B+root)/(2*A);
    for(const X of [bx,cx])near(Math.abs(h*x-X*s)/Math.hypot(h,X),r);
    near((cx-bx)*h,2*r*Math.sqrt(d*d-r*r)*(s+r)/(s-r));
  }
  for(const L of [2,4,7]){
    // Bisector at B is the x-axis. A and C make equal opposite angles with it.
    const A=[3*L/4,L/2],B=[0,0],C=[3*L/2,-L],D=[C[0]/2,C[1]/2],E=[L,0];
    near(distance(A,D),L);near(distance(B,E),L);near(A[0],D[0]);
    near(determinant([E[0]-A[0],E[1]-A[1]],[C[0]-A[0],C[1]-A[1]]),0);
    near(distance(A,B),L*Math.sqrt(13)/4);near(distance(B,C),L*Math.sqrt(13)/2);
    near(distance(A,C),3*L*Math.sqrt(5)/4);
  }
  for(const [c,b,leg] of [[10,3,8],[12,4,9],[9,2,7]]){
    const a=c-b,d=a-b,u=(d*d+leg*leg-c*c)/(2*d),h=Math.sqrt(leg*leg-u*u);
    const dm=[u/2-a,h/2],bisector=[-1+(u+b-a)/c,h/c];
    near(determinant(dm,bisector),0);near(Math.hypot(u+b-a,h),c);
    near((a+b)*h/2,c*h/2);
  }
});
