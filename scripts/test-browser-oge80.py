import json,os,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base=os.environ.get('TOCHKA_QA_BASE_URL','http://127.0.0.1:3002/tgminiapp-ege').rstrip('/')
rows=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import{batchTasks}from'./scripts/oge10-author-batch.mjs';console.log(JSON.stringify(batchTasks().map(t=>({id:t.id,answer:t.answerRule.value,prototype:t.editorialPrototypeId,prompt:t.prompt}))));"],text=True))
errors=[];checks=[];art=Path('/workspace/scratch/qa-oge80');art.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for width in [1440,390,820]:
  ctx=b.new_context(viewport={'width':width,'height':1000},has_touch=True);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  selected=rows if width==1440 else rows[::10]
  for row in selected:
   route='/#tasks?exam=ОГЭ&subject=math&mode=number&number=10&task='+row['id']
   page.goto(base+route,wait_until='networkidle');expect(page.locator('#task-answer')).to_be_visible(timeout=30000)
   expect(page.locator('.task-prompt')).to_have_text(row['prompt'])
   page.locator('#task-answer').fill(row['answer'].replace('.',','));page.get_by_role('button',name='Проверить ответ',exact=True).click()
   expect(page.locator('#task-answer')).to_have_count(0)
   page.goto(base+route+'&answered=1',wait_until='networkidle');expect(page.locator('.task-verdict-correct')).to_be_visible()
   page.get_by_role('button',name='Посмотреть решение',exact=True).click();expect(page.locator('#task-solution')).to_be_visible()
   expect(page.locator('.katex-error')).to_have_count(0)
  page.reload(wait_until='networkidle');expect(page.locator('.task-verdict-correct')).to_be_visible()
  state=page.evaluate("JSON.parse(localStorage.getItem('tochka-learning-v2'))")
  assert len([e for e in state['events'] if e['kind']=='answer_checked'])==len(selected)
  page.goto(base+'/#answered?exam=ОГЭ&subject=math',wait_until='networkidle');expect(page.locator('[data-answered-task]')).to_have_count(len(selected))
  for theme in ['light','dark']:
   page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme);page.wait_for_function('document.documentElement.scrollWidth<=innerWidth+1');page.screenshot(path=str(art/f'{width}-{theme}.png'))
  checks.append({'width':width,'conditions_answers_solutions':len(selected),'reload':True});ctx.close()
 b.close()
assert not errors,errors
print(json.dumps({'checks':checks,'pageErrors':errors,'realSafari':False}))
