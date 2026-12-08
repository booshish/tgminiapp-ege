"""Catalogue grid/profile layout, production export and isolated user state."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base=os.environ.get('TOCHKA_QA_BASE_URL','http://127.0.0.1:3002/tgminiapp-ege').rstrip('/')
art=Path('/workspace/scratch/qa-catalog-layout');art.mkdir(parents=True,exist_ok=True)
errors=[];measures=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for width in [320,390,768,820,1024,1440]:
  ctx=browser.new_context(viewport={'width':width,'height':1000},has_touch=True)
  page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  for exam,subject,level in [('ОГЭ','math',''),('ЕГЭ','math','profile'),('ОГЭ','russian',''),('ЕГЭ','informatics','')]:
   page.goto(base+f'/#catalog?exam={exam}&subject={subject}&level={level}&mode=number',wait_until='networkidle')
   catalog=page.get_by_role('region',name='Каталог заданий')
   expect(catalog.locator('[data-catalog-number]').first).to_be_visible(timeout=30000)
   history=catalog.get_by_role('button',name='Решённые задачи',exact=True)
   expect(history).to_have_count(1)
   numbers=catalog.locator('[data-catalog-number]').evaluate_all('(xs)=>xs.map(x=>+x.dataset.catalogNumber)')
   assert numbers==list(range(1,len(numbers)+1)),numbers
   data=catalog.evaluate('''el=>{
    const grids=[...el.querySelectorAll('.catalog-number-grid')];const cards=[...el.querySelectorAll('[data-catalog-number]')];
    const h=el.querySelector('.catalog-answered-link');
    return {after:!!(cards.at(-1).compareDocumentPosition(h)&Node.DOCUMENT_POSITION_FOLLOWING),
     maxHeight:Math.max(...cards.map(c=>c.getBoundingClientRect().height)),
     bounds:cards.every(c=>{const r=c.getBoundingClientRect(),g=c.parentElement.getBoundingClientRect();return r.left>=g.left-1&&r.right<=g.right+1&&c.scrollWidth<=c.clientWidth+1;}),
     columns:grids.map(g=>getComputedStyle(g).gridTemplateColumns),
     starts:grids.map(g=>g.getBoundingClientRect().left),
     aligned:grids.every(g=>getComputedStyle(g).alignItems==='start')};}''')
   assert data['after'] and data['bounds'] and data['aligned'],data
   assert max(data['starts'])-min(data['starts'])<1,data
   assert len(set(data['columns']))==1,data
   assert catalog.locator('.preparation-modes,.variant-launch-card').count()==0
   for theme in ['light','dark']:
    page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
    page.wait_for_function('document.documentElement.scrollWidth<=innerWidth+1')
   if subject=='math' and exam=='ЕГЭ':
    measures.append({'width':width,**data})
    catalog.locator('.catalog-part-heading').last.evaluate("e=>e.scrollIntoView({block:'start'})")
    assert catalog.locator('.catalog-part-heading').last.bounding_box()['y']>=-1
    page.screenshot(path=str(art/f'catalog-{width}-dark.png'))
   if subject=='math' and exam=='ОГЭ':
    history.click();expect(page.get_by_role('heading',name='Уже отвеченные задания',exact=True)).to_be_visible()
  page.goto(base+'/#profile',wait_until='networkidle')
  profile=page.locator('.profile-settings')
  expect(profile.locator('p')).to_have_count(0)
  assert profile.evaluate("e=>getComputedStyle(e).borderTopWidth")=='0px'
  group=page.get_by_role('group',name='Повторное появление решённых заданий',exact=True)
  expect(group.get_by_role('button')).to_have_count(3)
  group.get_by_role('button',name='1 неделя',exact=True).click()
  state=page.evaluate("localStorage.getItem('tochka-learning-v2')")
  page.reload(wait_until='networkidle');expect(group.get_by_role('button',name='1 неделя',exact=True)).to_have_attribute('aria-pressed','true')
  assert page.evaluate("localStorage.getItem('tochka-learning-v2')")==state
  for theme in ['light','dark']:
   page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
   page.wait_for_function('document.documentElement.scrollWidth<=innerWidth+1')
   page.screenshot(path=str(art/f'profile-{width}-{theme}.png'))
  ctx.close()
 browser.close()
assert not errors,errors
print(json.dumps({'measurements':measures,'pageErrors':errors,'realSafari':False}))
