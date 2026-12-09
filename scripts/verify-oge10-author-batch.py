import sys,json,re
from fractions import Fraction as F
# Boundary checks independent of the selected ten numeric instances.
assert sum(a+b==0 for a in range(10) for b in range(10))==1
assert sum(a+b==18 for a in range(10) for b in range(10))==1
rows=json.load(sys.stdin);assert len(rows)==80
results=[]
for t in rows:
 k=t['editorialPrototypeId'].removeprefix('oge36-n10-');p=t['prompt'];nums=list(map(int,re.findall(r'(?<![\w.])\d+(?![\w.])',p)))
 if k in ['count-ratio','complement-count','remainder-allocation','union-with-remainder']:
  n,a=nums[:2];assert n>0 and 0<a<n
  if k=='count-ratio':pool=[True]*a+[False]*(n-a)
  elif k=='complement-count':pool=[False]*a+[True]*(n-a)
  elif k=='remainder-allocation':
   assert (n-a)%2==0;groups=[[],[]]
   for index in range(n-a):groups[index%2].append(index)
   pool=[True]*len(groups[0])+[False]*(n-len(groups[0]))
  else:
   b,c=nums[2:4];assert n-a-b-c>=0 and (n-a-b-c)%2==0
   u=(n-a-b-c)//2;pool=['first']*a+['second']*b+['third']*c+['fourth']*u+['fifth']*u
   assert len(pool)==n;pool=[x in ['first','fifth'] for x in pool]
  exact=F(sum(pool),len(pool))
 elif k=='opposite-probability':
  prob=F(re.search(r'равна ([0-9.]+)',p)[1].rstrip('.'));pool=range(100);assert (prob*100).denominator==1
  exact=F(sum(x>=int(prob*100) for x in pool),100)
 elif k=='digit-pairs':
  s=int(re.search(r'сумма выбранных цифр равна (\d+)',p)[1]);assert 0<=s<=18
  pairs=[(a,b) for a in range(10) for b in range(10)];exact=F(sum(a+b==s for a,b in pairs),100)
 elif k=='disjoint-union':
  n=int(re.search(r'содержит (\d+)',p)[1]);a=int(re.search(r'Из них (\d+)',p)[1]);b=int(re.search(r'», (\d+) —',p)[1]);assert 0<a+b<=n
  pool=['a']*a+['b']*b+['c']*(n-a-b);exact=F(sum(x!='c' for x in pool),n)
 elif k=='nested-events':
  pairs=re.findall(r'P\(T > (\d+)\) = ([0-9.]+)',p);assert len(pairs)==2
  low,high=map(lambda x:(int(x[0]),F(x[1].rstrip('.'))),pairs);assert low[0]<high[0] and 1>=low[1]>=high[1]>=0
  assert (low[1]*100).denominator==(high[1]*100).denominator==1
  pool=['early']*(100-int(low[1]*100))+['middle']*int((low[1]-high[1])*100)+['late']*int(high[1]*100)
  exact=F(pool.count('middle'),len(pool))
 else:raise AssertionError(k)
 assert 0<=exact<=1
 assert F(t['answerRule']['value'])==exact,(t['id'],exact,t['answerRule'])
 assert F(t['answerDisplay'].replace(',','.'))==exact
 assert str(t['answerRule']['value']) in t['solution'][-1]['text']
 results.append({'id':t['id'],'exact':str(exact),'method':'independent-statement-parsing-and-finite-enumeration','expertReviewed':False})
assert len({r['id'] for r in results})==80
print(json.dumps(results,ensure_ascii=False))
