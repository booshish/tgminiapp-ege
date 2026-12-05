import test from 'node:test';
import assert from 'node:assert/strict';
import { createContentLoader } from './content-source-loader.mjs';
import { createComponentLoader } from './component-source-loader.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const {taskBankAvailable, taskBankViewBlocked}=createContentLoader()('src/lib/task-bank-availability.ts');
test('bank pause blocks direct practice, searches, saved-task lists and mock replays without changing records',()=>{
  assert.equal(taskBankAvailable,false);
  for(const view of ['mock','mistakes','review']) assert.equal(taskBankViewBlocked(view),true);
  assert.equal(taskBankViewBlocked('catalog'),false);
  assert.equal(taskBankViewBlocked('tasks',undefined,'probability-balls'),true);
  assert.equal(taskBankViewBlocked('favorites','task'),true);
  assert.equal(taskBankViewBlocked('favorites'),false);
  for(const view of ['theory','home','profile','premium','progress','trainer','help']) assert.equal(taskBankViewBlocked(view),false);
  assert.equal(taskBankViewBlocked('favorites','theory'),false);
});
test('saved direct routes render the pause notice instead of conditions or a mock attempt',()=>{
  const load=createComponentLoader();
  const navigation=load('src/hooks/use-study-navigation.ts');
  const {StudyApp}=load('src/components/study-app.tsx');
  for(const view of ['tasks','mock','mistakes']){
    navigation.useStudyNavigation=()=>({route:{view,taskIndex:0,taskId:'probability-balls'},navigate:()=>{},back:()=>{}});
    const html=renderToStaticMarkup(createElement(StudyApp));
    assert.match(html,/Банк заданий временно недоступен/);
    assert.doesNotMatch(html,/id="task-answer"|class="task-prompt"/);
    assert.match(html,/Нижняя навигация/);
  }
});
