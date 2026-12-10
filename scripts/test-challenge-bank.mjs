import {createContentLoader} from './content-source-loader.mjs';
import {retiredCollection} from './fixtures/retired-content.mjs';
import assert from "node:assert/strict";
import test from "node:test";
import katex from "katex";

const load=createContentLoader();
const { challengeTasks, challengePrototypes, challengeGeneratorCases }=load('src/lib/content/challenge-bank.ts');
const {checkTaskAnswer}=load('src/lib/tasks.ts');
const byId = new Map(challengeTasks.map(t=>[t.id,t]));
const fixed=(value)=>String(Number(value.toFixed(9)));

test("retired challenge source stays absent while authorized package identities remain intact",()=>{
 retiredCollection('src/lib/content/challenge-bank.ts','challengeTasks',12);
 assert.equal(challengePrototypes.length,4);
 assert.equal(new Set(challengePrototypes.map(p=>p.id)).size,4);
});

test("Сложные дроби: независимое рациональное вычисление и проверка неправильного порядка действий",()=>{
  for(const c of challengeGeneratorCases.filter(c=>c.family==="oge-6-multi-step-fractions")){
    const {k}=c.parameters,t=byId.get(c.taskId);
    // Rational arithmetic through common denominators, without the generator's answer formula.
    const firstNumerator=k*3+2, firstDenominator=6;
    const quotientNumerator=firstNumerator*6, quotientDenominator=firstDenominator*5;
    const resultNumerator=quotientNumerator*4-k*quotientDenominator, resultDenominator=quotientDenominator*4;
    assert.equal(checkTaskAnswer(`${resultNumerator}/${resultDenominator}`,t.answerRule).correct,true);
    assert.equal(checkTaskAnswer(fixed(resultNumerator/resultDenominator).replace(".",","),t.answerRule).correct,true);
    const wrong=k/2+(1/3)/(5/6)-k/4;
    assert.equal(checkTaskAnswer(fixed(wrong),t.answerRule).correct,false);
  }
});

test("Рациональное уравнение: найден правильный корень, запрещённый корень отвергнут",()=>{
  for(const c of challengeGeneratorCases.filter(c=>c.family==="oge-9-rational-domain")){
    const {sum,product,forbidden}=c.parameters,t=byId.get(c.taskId);
    const D=sum**2-4*product;
    assert(D>0);
    const roots=[(sum-Math.sqrt(D))/2,(sum+Math.sqrt(D))/2];
    const accepted=roots.filter(x=>x!==forbidden);
    assert.equal(accepted.length,1);
    assert.equal((accepted[0]**2-sum*accepted[0]+product)/(accepted[0]-forbidden),0);
    assert.equal(checkTaskAnswer(String(accepted[0]),t.answerRule).correct,true);
    assert.equal(checkTaskAnswer(String(forbidden),t.answerRule).correct,false);
  }
});

test("Логарифмическое уравнение: корни вычислены независимо и проверены в исходных логарифмах",()=>{
  for(const c of challengeGeneratorCases.filter(c=>c.family==="ege-6-logarithm-domain")){
    const {firstShift:a,secondShift:b,argument:m}=c.parameters,t=byId.get(c.taskId);
    const sum=a+b,constant=a*b-m,D=sum**2-4*constant;
    const roots=[(sum-Math.sqrt(D))/2,(sum+Math.sqrt(D))/2];
    const valid=roots.filter(x=>x>a&&x>b);
    assert.equal(valid.length,1);
    const x=valid[0];
    assert(Math.abs(Math.log2(x-a)+Math.log2(x-b)-Math.log2(m))<1e-10);
    assert.equal(checkTaskAnswer(String(x),t.answerRule).correct,true);
    const invalid=roots.find(x=>x<=Math.max(a,b));
    assert.equal(checkTaskAnswer(String(invalid),t.answerRule).correct,false);
  }
});

test("Сопряжённые выражения: непосредственное вычисление и все формулы проходят проверку",()=>{
  for(const c of challengeGeneratorCases.filter(c=>c.family==="ege-7-conjugate-fractions")){
    const {firstRadicand:a,secondRadicand:b,exponent:k}=c.parameters,t=byId.get(c.taskId);
    assert(a>0&&b>0&&a!==b);
    const u=Math.sqrt(a),v=Math.sqrt(b);
    const expected=(u+v)/(u-v)+(u-v)/(u+v)+(1/2)**(-k);
    assert.equal(checkTaskAnswer(fixed(expected),t.answerRule).correct,true);
    assert.equal(checkTaskAnswer(fixed(expected+1),t.answerRule).correct,false);
  }
  for(const t of challengeTasks)for(const formula of[t.conditionLatex,...t.solution.map(s=>s.latex)].filter(Boolean)){
    assert.doesNotThrow(()=>katex.renderToString(formula,{throwOnError:true,strict:"error"}),t.id);
  }
});
