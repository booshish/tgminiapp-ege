import json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1];base=os.environ.get('TOCHKA_QA_BASE_URL','http://127.0.0.1:3002/tgminiapp-ege').rstrip('/');errors=[];results=[]
inv=json.loads((root/'docs/task-bank-removal-inventory-20261209.json').read_text());fixture=json.loads((root/'docs/task-bank-retirement-progress-fixture.json').read_text())
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for width in [390,820,1440]:
  ctx=b.new_context(viewport={'width':width,'height':1000},has_touch=width<900);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));req=[]
  page.on('request',lambda r:req.append(r.url) if '/task-packages/' in r.url else None)
  page.add_init_script('if(!localStorage.getItem("tochka-learning-v2"))localStorage.setItem("tochka-learning-v2",'+json.dumps(json.dumps(fixture))+');')
  page.goto(base+'/#catalog?exam=ОГЭ&subject=math&mode=number',wait_until='networkidle')
  for n,count in [(6,130),(7,80),(8,70),(10,83)]:expect(page.locator(f'[data-catalog-number="{n}"]')).to_contain_text(f'Задач: {count}')
  for theme in ['light','dark']:
   for n in [6,7,8,10]:
    row=next(t for f in (root/'public/task-packages').glob('*.json') for t in json.loads(f.read_text()) if t['examNumber']==n)
    page.goto(base+f'/#tasks?exam=ОГЭ&subject=math&mode=number&number={n}&task='+row['id'],wait_until='networkidle')
    expect(page.locator('#task-answer')).to_be_visible(timeout=20000);expect(page.locator('.task-prompt')).to_contain_text(row['prompt'][:18]);page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   page.screenshot(path=f'/tmp/retirement-{width}-{theme}.png')
  page.goto(base+'/#tasks?exam=ОГЭ&subject=math&mode=number&number=15&task=triangle-sine',wait_until='networkidle')
  expect(page.locator('#task-answer')).to_have_count(0)
  page.goto(base+'/#profile',wait_until='networkidle');expect(page.locator('#main-content[aria-busy="false"]')).to_be_visible()
  page.reload(wait_until='networkidle')
  saved=page.evaluate('JSON.parse(localStorage.getItem("tochka-learning-v2"))');assert saved['events']==fixture['events'];assert saved['game']==fixture['game']
  assert all(not any(s['file'].split('/')[-1] in r for s in inv['shards'] if s['proposedRetired']) for r in req)
  results.append({'width':width,'themes':2,'numbers':[6,7,8,10],'retiredRouteBlocked':True,'oldJournalAndXP':True})
  ctx.close()
 b.close()
assert not errors,errors
print(json.dumps({'scenarios':results,'pageErrors':errors,'realSafari':False}))
