import json,sys,re,math
from fractions import Fraction as Q
from collections import Counter,defaultdict

batch=json.load(sys.stdin);tasks=batch['tasks'];checks=batch['checks']
catalog=json.load(open('docs/oge36-prototypes.json',encoding='utf-8'))
protos={p['id']:p for p in catalog['prototypes'] if p.get('number') in (6,7,8)}
assert len(protos)==28 and len(tasks)==280 and len(checks)==280
byid={t['id']:t for t in tasks};assert len(byid)==280 and len({c['id'] for c in checks})==280
assert set(byid)=={c['id'] for c in checks}

def q(x):
    if isinstance(x,str):return Q(x.replace(',','.'))
    return Q(x)
def diagram_ok(t):
    d=t.get('diagram')
    if d is None:return
    assert d['type']=='number-line' and d['min']<d['max'] and d['step']>0
    assert abs((d['max']-d['min'])/d['step']-round((d['max']-d['min'])/d['step']))<1e-8
    for p in d.get('points',[]):assert d['min']<=p['value']<=d['max'] and p['label']
    if 'interval' in d:assert d['min']<=d['interval']['from']<d['interval']['to']<=d['max']
def nline(c):
    d=c['params']['diagram'];assert len(d.get('points',[]))==1
    return d,d['points'][0]['value']

results=[];counts=Counter();answers=defaultdict(set);prompts=set()
for c in checks:
    t=byid[c['id']];kind=c['kind'];p=c['params'];proto=t['editorialPrototypeId']
    assert proto in protos and t['examType']==['ОГЭ'] and t['subjectId']=='math' and t['level'] is None
    assert t['examNumber']==protos[proto]['number'] and t['examVersionId']=='oge-math-2027-draft' and t['examYear']==2027 and t['part']==1
    assert t['prototypeId']==f"oge-math-n{t['examNumber']}-original" and t['topicId']==f"oge-math-n{t['examNumber']}"
    assert t['answerFormat']=='number' and t['answerRule']['type']=='number' and t['solution']
    assert t['publication']['id']==t['id'] and t['publication']['releaseStatus']=='ready'
    diagram_ok(t)
    if kind=='mixed-fraction-divisor':
        M,a,b,c0,d,N,e,f=p
        top=Q(M)+Q(a,b);bottom=Q(c0,d)-(Q(N)+Q(e,f));assert bottom
        expected=top/bottom
    elif kind=='scientific-powers':
        a,pa,b,pb=p;expected=Q(a*a*b)*Q(10)**(2*pa+pb)
    elif kind=='fraction-square-difference':
        a,b,c0,d=p;expected=Q(a,b)**2-Q(c0,d)
    elif kind=='signed-decimal-order':
        a,op,b,mulop,c0=p;A=q(a);B=q(b);C=q(c0);z=B*C if mulop=='*' else B/C;expected=A+z if op=='+' else A-z
    elif kind=='fraction-product-divisor':
        a,b,c0,d,e,f=p;expected=Q(a,b)/(Q(c0,d)*Q(e,f))
    elif kind=='fraction-brackets-product':
        a,b,op,c0,d,e,f=p;inside=Q(a,b)+Q(c0,d) if op=='+' else Q(a,b)-Q(c0,d);expected=inside*Q(e,f)
    elif kind=='decimal-difference':
        a,b=p;expected=q(a)-q(b)
    elif kind=='compound-denominator':
        A,b,c0,d=p;den=Q(b,c0)-Q(d);assert den;expected=q(A)/den
    elif kind=='decimal-product-quotient':
        if len(p)==3:a,_,b=p;expected=q(a)/q(b)
        else:a,_,b,_,c0=p;expected=q(a)*q(b)/q(c0)
    elif kind=='reduced-numerator':
        a,b,c0,d=p;value=Q(a,b)+Q(c0,d);assert value.denominator>0;expected=Q(value.numerator)
    elif kind=='negative-base-powers':
        a,ka,b,kb,c0=p;expected=q(a)*Q(-10)**ka+q(b)*Q(-10)**kb+q(c0)
    elif kind=='three-fraction-combination':
        a,b,o1,c0,d,o2,e,f=p;x=Q(a,b)+Q(c0,d) if o1=='+' else Q(a,b)-Q(c0,d);expected=x+Q(e,f) if o2=='+' else x-Q(e,f)
    elif kind=='given-denominator-numerator':
        a,b,op,c0,d,D=p;v=Q(a,b)+Q(c0,d) if op=='+' else Q(a,b)-Q(c0,d);assert D%v.denominator==0;expected=Q(v.numerator*(D//v.denominator))
    elif kind=='radical-interval':
        A=p['A'];lo=math.isqrt(A);assert lo*lo<A<(lo+1)**2;opts=p['options'];matches=[i+1 for i,s in enumerate(opts) if s.startswith(f'{lo} ≤')];assert len(matches)==1;expected=Q(matches[0])
    elif kind=='rational-interval':
        value=Q(p['n'],p['d']);matches=[]
        for i,s in enumerate(p['options']):
            m=re.search(r'(-?\d+) < .* < (-?\d+)',s);assert m;slo,shi=map(int,m.groups())
            if Q(slo)<value<Q(shi):matches.append(i+1)
        assert len(matches)==1;expected=Q(matches[0])
    elif kind=='rational-graduated-line':
        n,d=p['n'],p['d'];desc,v=nline(c);assert Q(str(v))==Q(n,d);expected=Q(n,d)
    elif kind=='ordered-rationals':
        values=[Q(n,d) for n,d in p['values']];ordered=sorted(values);target=[x for x in p['points'] if x['label']=='B'];assert len(target)==1;coord=Q(str(target[0]['value']));assert coord in ordered;expected=coord
    elif kind=='ordered-radicals':
        vals=[s*math.sqrt(a) for a,s in zip(p['radicands'],p['signs'])];ordered=sorted(vals);point='ABCD'.index(p['pointLabel']);coord=ordered[point];matched=[i for i,v in enumerate(vals) if abs(v-coord)<1e-9];assert len(matched)==1;codes=[j+1 for j,expression_index in enumerate(p['options']) if expression_index==matched[0]];assert len(codes)==1;expected=Q(codes[0])
    elif kind=='integer-between-scaled-roots':
        a,b,c0,d,_,=p['a'],p['b'],p['c'],p['d'],p['answer'];matches=[]
        for i,n in enumerate(p['options']):
            if n>0 and (a*a*b<n*n) and (n*n<c0*c0*d):matches.append(i+1)
        assert len(matches)==1;expected=Q(matches[0])
    elif kind=='radical-graduated-line':
        choices,target=p['choices'],p['target'];desc,v=nline(c);A=choices[target];assert abs(v-math.sqrt(A))<1e-10
        matches=[]
        for i,n in enumerate(choices):
            if math.floor(math.sqrt(n))==math.floor(v):matches.append(i+1)
        assert len(matches)==1;expected=Q(matches[0])
    elif kind=='sign-on-number-line':
        lo,hi,k0,expr=p['from'],p['to'],p['kmark'],p['expr'];assert hi<k0 or lo>k0
        sign=1 if (k0>(hi) if expr=='k−a' else hi<k0) else -1
        # A−k is positive when the whole interval lies to the right of k.
        if expr=='a−k':sign=1 if lo>k0 else -1
        expected=Q(1 if sign>0 else 2)
        desc=t['diagram'];assert desc['interval']['from']==lo and desc['interval']['to']==hi and desc['points'][0]['value']==k0
    elif kind=='integer-exponent-laws':
        a,r,s,power_t,u=p;E=r+s*power_t-u;assert a!=0 or E>=0;expected=Q(a)**E
    elif kind=='two-variable-monomial-powers':
        x,y,r,s,power_t,u=p;A=r-u;B=s*power_t-u;assert A%2==0 and B%2==0;expected=Q(x)**(A//2)*Q(y)**(B//2)
    elif kind=='root-even-monomial':
        a,x,r,y,s=p;expected=Q(abs(a*x**r*y**s))
    elif kind=='square-of-radical':
        a,b,c0,mode=p;expected=Q(a*a*b,c0) if mode=='direct' else Q(c0,a*a*b)
    elif kind=='product-of-radicals':
        coef,a,b,c0=p;product=a*b*c0;root=math.isqrt(product);assert root*root==product;expected=Q(coef*root)
    elif kind=='distributive-radicals':
        b,k0,op=p;assert math.isqrt(k0*k0*b*b)==k0*b;expected=Q((k0*b+b) if op=='+' else (k0*b-b))
    elif kind=='conjugate-radicals':
        a,b=p;expected=Q(a-b)
    else:raise AssertionError(kind)
    assert Q(t['answerRule']['value'])==expected,(t['id'],t['answerRule'],expected)
    shown=Q(t['answerDisplay'].replace(',','.'));assert shown==expected,(t['id'],t['answerDisplay'],expected)
    assert any(step['text'].startswith('Ответ:') for step in t['solution'])
    counts[(t['examNumber'],proto)]+=1;answers[proto].add(expected)
    normalized=' '.join((t['prompt']+' '+t.get('conditionLatex','')+' '+json.dumps(t.get('diagram'),sort_keys=True)).lower().split())
    assert normalized not in prompts,('duplicate statement',t['id']);prompts.add(normalized)
    results.append({'id':t['id'],'prototypeId':proto,'number':t['examNumber'],'answer':str(expected),'method':'independent exact rational arithmetic / exact interval or root ordering','expertReviewed':False})

for pid,p in protos.items():assert counts[(p['number'],pid)]==10,(pid,counts[(p['number'],pid)])
assert Counter(t['examNumber'] for t in tasks)=={6:130,7:80,8:70}
choice_families={'oge36-n7-radical-interval','oge36-n7-rational-interval','oge36-n7-ordered-radicals','oge36-n7-integer-between-scaled-roots','oge36-n7-radical-graduated-line','oge36-n7-sign-on-number-line'}
for pid in protos:
    rows=[json.dumps(c['params'],sort_keys=True) for c in checks if byid[c['id']]['editorialPrototypeId']==pid]
    assert len(set(rows))==10,(pid,'repeated parameters')
    if pid not in choice_families:assert len(answers[pid])>=8,(pid,len(answers[pid]))
print(json.dumps(results,ensure_ascii=False))
