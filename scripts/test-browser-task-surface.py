import json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1];base=os.environ.get('TOCHKA_QA_BASE_URL','http://127.0.0.1:3002/tgminiapp-ege').rstrip('/');alltasks=[t for f in (root/'public/task-packages').glob('*.json') for t in json.loads(f.read_text())]
root_task=next(t for t in alltasks if t['id']=='oge-math-oge36-n7-radical-interval-20261209-01');formula=next(t for t in alltasks if t['examNumber']==6);diagram=next(t for t in alltasks if t.get('diagram'));errors=[];results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for w in [320,390,820,1440]:
  ctx=b.new_context(viewport={'width':w,'height':1000},has_touch=w<900);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  for theme in ['light','dark']:
   for t in [root_task,formula,diagram]:
    page.goto(base+f'/#tasks?exam=ОГЭ&subject=math&mode=number&number={t["examNumber"]}&task={t["id"]}',wait_until='networkidle')
    page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
    expect(page.locator('.task-surface')).to_be_visible();expect(page.locator('.task-formula')).to_have_count(0)
    assert page.locator('.task-surface').evaluate('(e)=>getComputedStyle(e).borderTopWidth')=='1px'
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    for elem in page.locator('.task-surface .math-block').all():assert elem.evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgba(0, 0, 0, 0)'
    if t['id']==root_task['id']:expect(page.locator('.task-prompt')).to_contain_text('√13');expect(page.locator('.task-condition-expression')).to_have_count(0)
   page.screenshot(path=f'/tmp/task-surface-{w}-{theme}.png')
  page.goto(base+f'/#tasks?exam=ОГЭ&subject=math&mode=number&number=6&task={formula["id"]}',wait_until='networkidle')
  page.locator('#task-answer').fill(formula['answerDisplay']);page.get_by_role('button',name='Проверить ответ',exact=True).click();page.get_by_role('button',name='Посмотреть решение',exact=True).click()
  expect(page.locator('.task-surface #task-solution')).to_be_visible()
  page.get_by_role('button',name='Лента',exact=True).click();expect(page.locator('.practice-feed-card').first).to_be_visible();expect(page.locator('.task-formula')).to_have_count(0)
  assert page.locator('.practice-feed-card').first.evaluate('(e)=>getComputedStyle(e).borderTopWidth')=='1px'
  results.append({'width':w,'themes':2,'formulasPlain':True,'solutionInsideCard':True,'feed':True});ctx.close()
 b.close()
assert not errors,errors
print(json.dumps({'checks':results,'pageErrors':errors,'realSafari':False}))
