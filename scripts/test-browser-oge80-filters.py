import json,os
from playwright.sync_api import sync_playwright,expect
base=os.environ.get('TOCHKA_QA_BASE_URL','http://127.0.0.1:3002/tgminiapp-ege').rstrip('/')
kinds=['count-ratio','complement-count','remainder-allocation','opposite-probability','digit-pairs','union-with-remainder','disjoint-union','nested-events']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':1000})
 for k in kinds:
  id=f'oge-math-n10-{k}-20261209-01';sub=f'math-subtype-oge36-n10-{k}'
  page.goto(base+f'/#tasks?exam=ОГЭ&subject=math&mode=number&number=10&task={id}&subtypeId={sub}',wait_until='networkidle')
  page.get_by_role('button',name='Лента',exact=True).click()
  expect(page.locator('[data-feed-task]')).to_have_count(10)
  assert all(f'n10-{k}-20261209' in x for x in page.locator('[data-feed-task]').evaluate_all('(xs)=>xs.map(x=>x.dataset.feedTask)'))
  page.get_by_role('button',name='По одному',exact=True).click();page.locator('#task-answer').fill('черновик')
  page.reload(wait_until='networkidle');expect(page.locator('#task-answer')).to_have_value('черновик')
 assert page.evaluate("JSON.parse(localStorage.getItem('tochka-learning-v2')).events.length")==0
 b.close()
print(json.dumps({'subtypes':8,'tasks_per_subtype':10,'draft_reload':True,'unsubmitted_events':0}))
