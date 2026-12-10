import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base=os.environ.get('TOCHKA_QA_BASE_URL','http://127.0.0.1:3002/tgminiapp-ege').rstrip('/')
ids=['oge-math-count-ratio-20261205-'+x for x in ['light','models','sequence']]
errors=[];checks=[];art=Path('/workspace/scratch/qa-stable-answer');art.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for width in [390,820,1440]:
  ctx=b.new_context(viewport={'width':width,'height':1000},has_touch=True);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  def task(i):page.goto(base+'/#tasks?exam=ОГЭ&subject=math&mode=number&number=10&task='+ids[i],wait_until='networkidle')
  def state():return page.evaluate("JSON.parse(localStorage.getItem('tochka-learning-v2'))")
  def send(v):
   page.locator('#task-answer').fill(v)
   button=page.get_by_role('button',name='Проверить ответ',exact=True);button.scroll_into_view_if_needed()
   page.locator('#task-answer').evaluate('(e)=>window.beforeAnswerY=e.getBoundingClientRect().y')
   button.click()
  scale=page.get_by_role('progressbar',name='Шкала серии решённых задач').first
  for i,correct in enumerate(['0.375','0.37','0.35']):
   task(i);expect(page.locator('#task-answer')).to_be_visible(timeout=30000)
   expect(scale).to_be_visible()
   assert scale.bounding_box()['y']<page.locator('#task-answer').bounding_box()['y']
   start=page.locator('#task-answer').evaluate('(e)=>{window.savedAnswerNode=e;return e.getBoundingClientRect().y}')
   for n in range(i):
    send(str(81+n));expect(page.locator('.task-verdict-incorrect')).to_be_visible()
    expect(page.get_by_text(f'Использовано попыток: {n+1} из 3. Осталось: {2-n}.',exact=True)).to_be_visible()
    assert page.locator('#task-answer').evaluate('(e)=>e===window.savedAnswerNode')
    assert abs(page.locator('#task-answer').bounding_box()['y']-page.evaluate('window.beforeAnswerY'))<2
    assert len([e for e in state()['events'] if e['kind']=='answer_checked' and e['taskId']==ids[i]])==n+1
    page.get_by_role('button',name='Лента',exact=True).click();expect(page.locator('[data-feed-task="'+ids[i]+'"]')).to_be_visible()
    page.get_by_role('button',name='По одному',exact=True).click()
    page.reload(wait_until='networkidle');expect(page.locator('#task-answer')).to_be_editable()
    page.locator('#task-answer').evaluate('(e)=>window.savedAnswerNode=e');start=page.locator('#task-answer').bounding_box()['y']
   send(correct);expect(page.locator('.task-verdict-correct')).to_be_visible()
   expect(scale).to_have_attribute('aria-valuenow',str(i+1))
   expect(page.locator('#task-answer')).to_have_attribute('readonly','')
   expect(page.get_by_text('Ответ сохранён. Задача перенесена в «Уже отвеченные».',exact=True)).to_have_count(0)
   assert page.locator('#task-answer').evaluate('(e)=>e===window.savedAnswerNode')
   assert abs(page.locator('#task-answer').bounding_box()['y']-page.evaluate('window.beforeAnswerY'))<2
   page.reload(wait_until='networkidle');expect(scale).to_have_attribute('aria-valuenow',str(i+1))
  # New fourth task: three wrong checks, exactly three journal entries, restoration.
  id='oge-math-n10-count-ratio-20261209-01'
  page.goto(base+'/#tasks?exam=ОГЭ&subject=math&mode=number&number=10&task='+id,wait_until='networkidle')
  for n in range(3):send(str(91+n));expect(page.locator('.task-verdict-incorrect')).to_be_visible()
  expect(scale).to_have_attribute('aria-valuenow','0');expect(page.locator('#task-answer')).to_have_attribute('readonly','')
  page.get_by_role('button',name='Восстановить общую серию',exact=True).click();expect(page.get_by_text('Общая серия восстановлена.',exact=True)).to_be_visible();expect(scale).to_have_attribute('aria-valuenow','3')
  saved=state();page.reload(wait_until='networkidle');assert state()['game']==saved['game'];expect(scale).to_have_attribute('aria-valuenow','3')
  skipid='oge-math-n10-count-ratio-20261209-02'
  page.goto(base+'/#tasks?exam=ОГЭ&subject=math&mode=number&number=10&task='+skipid,wait_until='networkidle')
  page.locator('#task-answer').fill('черновик пропуска')
  page.get_by_role('button',name='Пропустить / Следующее',exact=True).click()
  expect(scale).to_have_attribute('aria-valuenow','0')
  assert len([e for e in state()['events'] if e['taskId']==skipid and e.get('skipped')])==1
  for theme in ['light','dark']:
   page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme);page.wait_for_function('document.documentElement.scrollWidth<=innerWidth+1');page.screenshot(path=str(art/f'{width}-{theme}.png'))
  page.goto(base+'/#answered?exam=ОГЭ&subject=math',wait_until='networkidle');expect(page.locator('[data-answered-task]')).to_have_count(5)
  checks.append(f'{width}px_attempts_1_2_3_same_DOM_position_series_reload_recovery_modes');ctx.close()
 b.close()
assert not errors,errors
print(json.dumps({'checks':checks,'pageErrors':errors,'realSafari':False}))
