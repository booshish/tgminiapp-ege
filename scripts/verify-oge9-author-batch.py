import sys,json,re,ast,math
from fractions import Fraction as F

def expression(s,x):
 s=s.replace('\\left','').replace('\\right','')
 while '\\frac' in s:
  s,n=re.subn(r'\\frac\{([^{}]*)\}\{([^{}]*)\}',r'((\1)/(\2))',s)
  assert n
 s=s.replace('^','**').replace(' ','')
 s=re.sub(r'(?<=[0-9x)])(?=[x(])','*',s)
 def calc(n):
  if isinstance(n,ast.Constant):return F(str(n.value))
  if isinstance(n,ast.Name):assert n.id=='x';return x
  if isinstance(n,ast.UnaryOp):return -calc(n.operand) if isinstance(n.op,ast.USub) else calc(n.operand)
  a,b=calc(n.left),calc(n.right)
  if isinstance(n.op,ast.Add):return a+b
  if isinstance(n.op,ast.Sub):return a-b
  if isinstance(n.op,ast.Mult):return a*b
  if isinstance(n.op,ast.Div):return a/b
  assert isinstance(n.op,ast.Pow) and b.denominator==1
  return a**int(b)
 return calc(ast.parse(s,mode='eval').body)
rows=json.load(sys.stdin);assert len(rows)==80
results=[]
for t in rows:
 k=t['editorialPrototypeId'].removeprefix('oge36-n9-');p=t['batchParameters'];f=lambda v:F(*v) if isinstance(v,list) else F(v)
 if k=='linear-simple':roots=[F(p['c']-p['a'],p['b']-p['d'])]
 elif k=='linear-fraction-coefficients':roots=[(f(p['d'])-f(p['b']))/(f(p['a'])-f(p['c']))]
 elif k=='linear-brackets':roots=[F(p['f']-p['a']-p['b']*p['c'],p['b']*p['d']-p['e'])]
 elif k=='equality-of-squares':assert p['a']!=p['b'];roots=[F(-p['a']-p['b'],2)]
 elif k=='variable-denominator':
  assert p['a']*p['b']*p['d']!=0
  roots=[(F(p['a'],p['d'])-p['c'])/p['b']]
  assert p['b']*roots[0]+p['c']!=0
 else:
  if k=='full-quadratic':a,b,c=p['a'],p['b'],p['c']
  elif k=='pure-quadratic':a,b,c=p['a'],0,p['c']
  else:
   assert k=='zero-product';a=(1 if p['firstIsX'] else p['a'])*p['b'];b=-a*(p['first']+p['second']);c=a*p['first']*p['second']
  D=b*b-4*a*c;assert a!=0 and D>0 and math.isqrt(D)**2==D
  roots=sorted([F(-b-math.isqrt(D),2*a),F(-b+math.isqrt(D),2*a)])
 expected=(min(roots) if p.get('selected')=='smaller' else max(roots))
 assert F(t['answerRule']['value'])==F(t['answerDisplay'].replace(',','.'))==expected,t['id']
 left,right=t['conditionLatex'].split('=')
 for root in roots:assert expression(left,root)==expression(right,root),(t['id'],root)
 assert t['solution'][-1]['text']==f"Ответ: {t['answerDisplay']}."
 results.append({'id':t['id'],'roots':[str(r) for r in roots],'exact':str(expected),'method':'exact-rational-coefficient-solver-and-independent-rendered-equation-substitution'})
assert len({r['id'] for r in results})==80
print(json.dumps(results,ensure_ascii=False))
