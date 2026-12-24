// Author-created equations for the four non-linear OGE №9 families.
const signed=n=>n<0?` - ${-n}`:` + ${n}`;
const coef=n=>n===1?'':n===-1?'-':String(n);
const display=n=>String(n).replace('.',',');
const choice=s=>s==='smaller'?'меньший':'больший';
const pick=(s,roots)=>s==='smaller'?Math.min(...roots):Math.max(...roots);

export function quadraticSpecs(){
 const specs=[];
 const pairs=[[-9,2],[-8,3],[-7,4],[-6,5],[-5,7],[-4,8],[-3,9],[-2,10],[-1,11],[1,12]];
 for(let i=0;i<10;i++){
  const [r,s]=pairs[i],a=i>=8?1:1+i%3,b=-a*(r+s),c=a*r*s;
  const selected=i%2?'larger':'smaller',result=pick(selected,[r,s]),D=b*b-4*a*c;
  const p=2,q=-(r+s)-p,right=p*q-r*s;
  specs.push({kind:'full-quadratic',editorialPrototypeId:'oge36-n9-full-quadratic',
   prompt:`Найдите оба действительных корня уравнения. В ответ запишите ${choice(selected)} корень.`,
   conditionLatex:i>=8?`\\left(x+${p}\\right)\\left(x${signed(q)}\\right)=${right}`:`${coef(a)}x^2${signed(b)}x${signed(c)}=0`,answerDisplay:display(result),
   solution:[{text:`${i>=8?'После раскрытия скобок и переноса правой части получаем коэффициенты':'Коэффициенты уравнения'}: a=${a}, b=${b}, c=${c}. Дискриминант D=b²−4ac=${D}.`},
    {text:`По формуле x=(−b±√D)/(2a) получаем корни ${r} и ${s}; оба удовлетворяют исходному уравнению.`},
    {text:`Требуется ${choice(selected)} корень: ${result}.`}],
   batchParameters:{a,b,c,selected,roots:[r,s],...(i>=8?{p,q,right}:{})}});
 }
 for(let i=0;i<10;i++){
  const n=3+i,d=n%2?2:1,scale=1+i%3,a=scale*d*d,c=-scale*n*n;
  const root=n/d,selected=i%2?'larger':'smaller',result=selected==='smaller'?-root:root;
  specs.push({kind:'pure-quadratic',editorialPrototypeId:'oge36-n9-pure-quadratic',
   prompt:`Найдите корни указанного уравнения. В ответ запишите ${choice(selected)} из них.`,
   conditionLatex:`${coef(a)}x^2${signed(c)}=0`,answerDisplay:display(result),
   solution:[{text:`Переносим постоянный член: ${a}x²=${-c}, значит x²=${n*n}/${d*d}.`},
    {text:`Оба корня: −${root} и ${root}; подстановка каждого даёт равенство.`},
    {text:`Выбираем ${choice(selected)} корень: ${result}.`}],
   batchParameters:{a,c,n,d,selected}});
 }
 const rows=[[-6,0],[-5,0],[0,4],[0,5],[0,6],[-8,2],[-7,3],[-4,9],[-3,10],[-2,11]];
 for(let i=0;i<10;i++){
  const [r,s]=rows[i],a=i<5?1+(i%2):1+(i%3),b=i<5?1:1+((i+1)%2);
  const first=i<5?0:r,second=i<5?(r||s):s;
  const selected=[0,1,5,7,9].includes(i)?'smaller':'larger',result=pick(selected,[first,second]);
  const factor1=i<5?'x':`(${coef(a)}x${signed(-a*first)})`;
  const factor2=`(${coef(b)}x${signed(-b*second)})`;
  specs.push({kind:'zero-product',editorialPrototypeId:'oge36-n9-zero-product',
   prompt:`Найдите значения x, при которых произведение равно нулю. Укажите ${choice(selected)} корень.`,
   conditionLatex:`${factor1}${factor2}=0`,answerDisplay:display(result),
   solution:[{text:'Произведение равно нулю, когда хотя бы один множитель равен нулю.'},
    {text:`Из первого множителя получается x=${first}, из второго x=${second}. Оба значения обращают произведение в нуль.`},
    {text:`Нужный ${choice(selected)} корень: ${result}.`}],
   batchParameters:{a,b,first,second,selected,firstIsX:i<5}});
 }
 const roots=[-8,-6,-4,-2,1,3,5,7,9,11];
 for(let i=0;i<10;i++){
  const root=roots[i],b=1+i%3,c=5+i%4,d=2+i%2,den=b*root+c,a=d*den;
  if(!a||!b||!d||!den)throw Error('Degenerate rational equation');
  specs.push({kind:'variable-denominator',editorialPrototypeId:'oge36-n9-variable-denominator',
   prompt:'Найдите x из равенства. Проверьте допустимость полученного значения для знаменателя.',
   conditionLatex:`\\frac{${a}}{${coef(b)}x+${c}}=${d}`,answerDisplay:display(root),
   solution:[{text:`Знаменатель не должен равняться нулю: ${b}x+${c}≠0.`},
    {text:`Умножаем на ненулевой знаменатель: ${b}x+${c}=${a}/${d}=${den}. Следовательно, x=${root}.`},
    {text:`При x=${root} знаменатель равен ${den}≠0, левая часть ${a}/${den}=${d}. Корень допустим.`}],
   batchParameters:{a,b,c,d,root}});
 }
 return specs;
}
