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
    expect(page.locator('.task-condition-panel').first).to_be_visible();expect(page.locator('.task-formula')).to_have_count(0)
    style=page.locator('.task-condition-panel').first.evaluate('(e)=>({background:getComputedStyle(e).backgroundColor,border:getComputedStyle(e).borderTopWidth})')
    assert style['background']==('rgb(234, 241, 231)' if theme=='light' else 'rgb(48, 67, 51)'),style
    assert style['border']=='0px'
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    for elem in page.locator('.task-condition-panel .math-block').all():assert elem.evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgba(0, 0, 0, 0)'
    if w==390 and t['id']==formula['id']:
     page.keyboard.press('Tab');page.locator('.task-condition-panel .math-block').evaluate('(e)=>e.focus()')
     focused=page.locator('.task-condition-panel .math-block').evaluate('(e)=>({visible:e.matches(":focus-visible"),style:getComputedStyle(e).outlineStyle,width:getComputedStyle(e).outlineWidth})')
     assert focused['visible'] and focused['style']=='solid' and focused['width']=='3px',focused
    if t['id']==root_task['id']:expect(page.locator('.task-prompt')).to_contain_text('√13');expect(page.locator('.task-condition-panel .math-block')).to_have_count(0)
   page.screenshot(path=f'/tmp/task-condition-{w}-{theme}.png')
   if w==320 and theme=='dark':
    media=page.locator('.task-condition-panel').first.evaluate('''e=>{const table=document.createElement('table');table.innerHTML='<tbody><tr>'+Array.from({length:18},(_,i)=>`<td>ячейка-${i}-длинные-данные</td>`).join('')+'</tr></tbody>';e.append(table);const image=document.createElement('img');image.alt='Тест адаптивного рисунка';image.width=900;image.height=500;image.src='data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="900" height="500"/%3E';e.append(image);return {panel:e.clientWidth,tableClient:table.clientWidth,tableScroll:table.scrollWidth,overflow:getComputedStyle(table).overflowX,imageWidth:image.getBoundingClientRect().width,page:document.documentElement.scrollWidth}}''')
    assert media['tableClient']<=media['panel'] and media['tableScroll']>media['tableClient'] and media['overflow']=='auto',media
    assert media['imageWidth']<=media['panel'] and media['page']<=w+1,media
  page.goto(base+f'/#tasks?exam=ОГЭ&subject=math&mode=number&number=6&task={formula["id"]}',wait_until='networkidle')
  assert page.locator('#task-answer').evaluate('(e)=>!e.closest(".task-condition-panel")')
  assert page.locator('#task-input-help').evaluate('(e)=>!e.closest(".task-condition-panel")')
  assert page.locator('.task-check-button').evaluate('(e)=>!e.closest(".task-condition-panel")')
  page.locator('#task-answer').fill(formula['answerDisplay']);page.get_by_role('button',name='Проверить ответ',exact=True).click();page.get_by_role('button',name='Посмотреть решение',exact=True).click()
  expect(page.locator('.task-verdict')).to_be_visible();assert page.locator('.task-verdict').evaluate('(e)=>!e.closest(".task-condition-panel")')
  expect(page.locator('#task-solution')).to_be_visible();assert page.locator('#task-solution').evaluate('(e)=>!e.closest(".task-condition-panel")')
  page.get_by_role('button',name='Лента',exact=True).click();expect(page.locator('.practice-feed-card .task-condition-panel').first).to_be_visible();expect(page.locator('.task-formula')).to_have_count(0)
  assert page.locator('.practice-feed-card input').count()==0
  results.append({'width':w,'themes':2,'conditionSurface':True,'answerAndSolutionOutside':True,'feed':True,'keyboardFocus':w==390});ctx.close()
 b.close()
assert not errors,errors
print(json.dumps({'checks':results,'pageErrors':errors,'realSafari':False}))
