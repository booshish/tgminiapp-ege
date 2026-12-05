"""Independent exact calculation from the actual statements, no project answer engine."""
import json, re, sys
from fractions import Fraction
from math import comb

tasks=json.load(sys.stdin)
assert len(tasks)==3
results=[]
for t in tasks:
    nums=list(map(int,re.findall(r'\d+',t['prompt'])))
    if t['id'].endswith('-light'):
        assert len(nums)==2
        total,chosen=nums
        pool=[True]*chosen+[False]*(total-chosen)
        answer=Fraction(sum(pool),len(pool))
        assert answer==1-Fraction(total-chosen,total)
        method='enumeration-and-complement'
    elif t['id'].endswith('-models'):
        assert len(nums)==3
        a,b,c=nums
        pool=['crystal']*a+['molecule']*b+['cell']*c
        answer=Fraction(pool.count('molecule'),len(pool))
        assert answer==1-Fraction(a+c,a+b+c)
        method='category-enumeration-and-complement'
    else:
        assert t['id'].endswith('-sequence') and len(nums)==3
        total,animated,static=nums
        assert animated+static==total and total>=7 and 0<animated<total
        answer=Fraction(comb(total-1,animated-1),comb(total,animated))
        assert answer==Fraction(animated,total)
        method='exact-binomial-position-count'
    assert 0<answer<1
    assert Fraction(t['answerRule']['value'].replace(',','.'))==answer
    assert Fraction(t['answerDisplay'].replace(',','.'))==answer
    results.append({'id':t['id'],'exact':str(answer),'method':method,'expertReviewed':False})
print(json.dumps(results,ensure_ascii=False))
