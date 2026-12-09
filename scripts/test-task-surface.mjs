import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createComponentLoader} from './component-source-loader.mjs';
import {publishedCorpus} from './import-tasks.mjs';
const load=createComponentLoader(),{TaskCondition}=load('src/components/task-condition.tsx'),{TaskScreen}=load('src/components/task-screen.tsx');
const bank=publishedCorpus(),noop=()=>{};
const render=(C,props)=>renderToStaticMarkup(createElement(C,props));
test('all 363 real task conditions render without a separate formula callout; redundant root remains in the prompt',()=>{
 assert.equal(bank.length,363);
 for(const task of bank){const html=render(TaskCondition,{task});assert.ok(!html.includes('class="task-formula"'));assert.ok(!html.includes('katex-error'));}
 const root=bank.find(t=>t.id==='oge-math-oge36-n7-radical-interval-20261209-01');
 assert.ok(root.prompt.includes('√13'));assert.equal(root.conditionLatex,undefined);
 const html=render(TaskCondition,{task:root});assert.ok(html.includes('√13'));assert.ok(!html.includes('sqrt'));assert.ok(!html.includes('math-block'));
});
test('answer and revealed solution share one enclosing task surface for automatic and self assessment formats',()=>{
 const task=bank.find(t=>t.examNumber===6),state={...load('src/lib/practice.ts').emptyTaskState(),answer:task.answerDisplay,attempt:{id:'render-test',correct:true},solutionViewed:true,solutionVisible:true,selfSolutionVisible:true};
 for(const item of [task,{...task,answerRule:{type:'self'},answerFormat:'extended',part:2,selfCheckNotes:['Проверьте ход решения.']}]){
  const html=render(TaskScreen,{task:item,exam:'ОГЭ',topicTitle:'Тема',value:state,onChange:noop,onAnswer:noop,onSolutionViewed:noop,onNext:noop,onPrevious:noop,onBack:noop,maxPrimaryScore:2});
  assert.equal((html.match(/class="[^"]*\btask-surface\b/g)??[]).length,1);
  assert.ok(html.indexOf('task-surface')<html.indexOf('task-prompt'));
  assert.ok(html.indexOf('task-surface')<html.indexOf('id="task-solution"'));
 }
});
test('mathematical formulae, diagram illustrations and downloadable table data remain present without callouts',()=>{
 const fixture={...bank[0],conditionLatex:'\\frac{1}{2}+\\sqrt{9}',resources:[{name:'values.tsv',content:'x\ty\n1\t2'}],diagram:{type:'right-triangle',adjacent:4,opposite:3}};
 const html=render(TaskCondition,{task:fixture});assert.ok(html.includes('katex'));assert.ok(html.includes('<svg'));assert.ok(html.includes('values.tsv'));assert.ok(html.includes('data:text/plain'));assert.ok(!html.includes('class="task-formula"'));
});
