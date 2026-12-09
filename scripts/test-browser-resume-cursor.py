import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base=os.environ.get('TOCHKA_QA_BASE_URL','http://127.0.0.1:3002/tgminiapp-ege').rstrip('/')
ids=['oge-math-count-ratio-20261205-'+x for x in ['light','models','sequence']]
errors=[];checks=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for width in [390,820,1440]:
  ctx=b.new_context(viewport={'width':width,'height':1000},has_touch=True);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  route='/#tasks?exam=ОГЭ&subject=math&mode=number&number=10&task='+ids[0]+'&subtypeId=math-subtype-oge-10-not-red-ball'
  page.goto(base+route,wait_until='networkidle');expect(page.locator('#task-answer')).to_be_visible(timeout=30000)
  page.locator('#task-answer').fill('0.375');page.get_by_role('button',name='Проверить ответ',exact=True).click();expect(page.locator('.task-verdict-correct')).to_be_visible()
  def ledger():return page.evaluate("JSON.parse(localStorage.getItem('tochka-learning-v2'))")
  def reopen():
   page.locator('.practice-heading-row .back-link').click();expect(page.locator('.exam-catalog:visible')).to_be_visible()
   page.reload(wait_until='networkidle');page.locator('[data-catalog-number="10"]').click()
  saved=ledger()
  for n in range(3):
   reopen();expect(page.locator('#task-answer')).to_be_editable()
   assert page.url.find(ids[0])==-1,page.url
   assert ids[1] in page.url,page.url
   assert 'subtypeId=math-subtype-oge-10-not-red-ball' in page.url
   page.locator('#task-answer').fill('черновик')
   assert ledger()['events']==saved['events'] and ledger()['game']==saved['game']
  page.goto(base+'/#home',wait_until='networkidle')
  page.get_by_role('button',name='Продолжить решение',exact=True).click()
  expect(page.locator('#task-answer')).to_have_value('черновик')
  assert ids[1] in page.url and ledger()['game']==saved['game']
  page.get_by_role('button',name='Лента',exact=True).click();expect(page.locator('[data-feed-task]')).to_have_count(2)
  reopen();expect(page.get_by_role('button',name='Лента',exact=True)).to_have_attribute('aria-pressed','true')
  expect(page.locator('[data-feed-task="'+ids[0]+'"]')).to_have_count(0)
  page.get_by_role('button',name='По одному',exact=True).click();expect(page.locator('#task-answer')).to_have_value('черновик')
  for answer in ['0.37','0.35']:
   page.locator('#task-answer').fill(answer);page.get_by_role('button',name='Проверить ответ',exact=True).click();expect(page.locator('.task-verdict-correct')).to_be_visible();reopen()
  expect(page.locator('#task-answer')).to_have_count(0)
  expect(page.locator('.practice-empty')).to_be_visible()
  finished=ledger()
  page.reload(wait_until='networkidle');expect(page.locator('#task-answer')).to_have_count(0)
  page.goto(base+'/#answered?exam=ОГЭ&subject=math',wait_until='networkidle');expect(page.locator('[data-answered-task]')).to_have_count(3)
  page.get_by_role('button',name='Открыть задачу 1',exact=True).click();expect(page.locator('.task-verdict-correct')).to_be_visible()
  assert ids[0] in page.url and 'answered=1' in page.url
  assert ledger()['events']==finished['events'] and ledger()['game']==finished['game']
  for theme in ['light','dark']:
   page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme);page.wait_for_function('document.documentElement.scrollWidth<=innerWidth+1')
  checks.append(f'{width}px_repeat_exit_reload_next_cursor_filter_order_modes_empty_history_no_XP_or_events');ctx.close()
 b.close()
assert not errors,errors
print(json.dumps({'checks':checks,'pageErrors':errors,'realSafari':False}))
