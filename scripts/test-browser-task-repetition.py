"""Controlled client clock against the production export; isolated storage only."""
import os,json
from datetime import datetime,timedelta,timezone
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base=os.environ.get('TOCHKA_QA_BASE_URL','http://127.0.0.1:3002/tgminiapp-ege').rstrip('/')
route='/#tasks?exam=ОГЭ&subject=math&mode=number&number=10&task=oge-math-count-ratio-20261205-light'
artifacts=Path('/workspace/scratch/qa-task-repetition');artifacts.mkdir(parents=True,exist_ok=True)
errors=[];checks=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for width in [390,820,1440]:
  ctx=browser.new_context(viewport={'width':width,'height':1000},has_touch=True)
  page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  start=datetime(2026,12,8,12,tzinfo=timezone.utc)
  page.clock.set_fixed_time(start)
  page.goto(base+'/#profile',wait_until='networkidle')
  setting=page.get_by_label('Повторное появление решённых заданий',exact=True)
  expect(setting.get_by_role('button',name='3 дня',exact=True)).to_have_attribute('aria-pressed','true');setting.get_by_role('button',name='1 день',exact=True).click()
  page.goto(base+route,wait_until='networkidle')
  expect(page.locator('#task-answer')).to_be_visible(timeout=30000)
  page.get_by_label('Скрыть решённые',exact=True).uncheck()
  page.locator('#task-answer').fill('0.375')
  page.get_by_role('button',name='Проверить ответ',exact=True).click()
  expect(page.locator('.task-verdict-correct')).to_be_visible()
  before=page.evaluate("JSON.parse(localStorage.getItem('tochka-learning-v2'))")
  def advance(t):
   page.clock.set_fixed_time(t)
   page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
  advance(start+timedelta(days=1)-timedelta(milliseconds=1))
  expect(page.locator('#task-answer')).to_have_attribute('readonly','')
  advance(start+timedelta(days=1))
  expect(page.locator('#task-answer')).to_be_editable()
  expect(page.locator('#task-answer')).to_have_value('0.375')
  page.get_by_label('Скрыть решённые',exact=True).check()
  page.get_by_role('button',name='Лента',exact=True).click()
  expect(page.locator('[data-feed-task="oge-math-count-ratio-20261205-light"]')).to_be_visible()
  page.get_by_role('button',name='По одному',exact=True).click()
  page.goto(base+'/#profile',wait_until='networkidle');setting.get_by_role('button',name='1 неделя',exact=True).click()
  page.goto(base+route,wait_until='networkidle')
  if page.get_by_role('button',name='Показать решённые',exact=True).count():page.get_by_role('button',name='Показать решённые',exact=True).click()
  page.get_by_label('Скрыть решённые',exact=True).uncheck()
  expect(page.locator('#task-answer')).to_have_attribute('readonly','')
  page.goto(base+'/#profile',wait_until='networkidle');setting.get_by_role('button',name='1 день',exact=True).click()
  page.goto(base+route,wait_until='networkidle');expect(page.locator('#task-answer')).to_be_editable()
  page.get_by_role('button',name='Проверить ответ',exact=True).click()
  expect(page.locator('.task-verdict-correct')).to_be_visible()
  after=page.evaluate("JSON.parse(localStorage.getItem('tochka-learning-v2'))")
  assert after['game']==before['game']
  assert len(after['events'])==len(before['events'])+1
  page.reload(wait_until='networkidle');expect(page.locator('#task-answer')).to_have_attribute('readonly','')
  advance(start+timedelta(days=2));expect(page.locator('#task-answer')).to_be_editable()
  page.locator('#task-answer').fill('0.123')
  page.reload(wait_until='networkidle');expect(page.locator('#task-answer')).to_have_value('0.123')
  expect(page.locator('#task-answer')).to_be_editable()
  for theme in ['light','dark']:
   page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
   page.wait_for_function('document.documentElement.scrollWidth<=innerWidth+1')
   page.screenshot(path=str(artifacts/f'{width}-{theme}.png'))
  checks.append(f'{width}px_default_boundaries_filters_modes_setting_changes_repeat_no_XP_reload_draft')
  ctx.close()
 browser.close()
assert not errors,errors
print(json.dumps({'checks':checks,'pageErrors':errors,'realSafari':False}))
