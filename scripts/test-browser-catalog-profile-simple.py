"""Responsive catalogue/profile regression against the production export."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base=os.environ.get('TOCHKA_QA_BASE_URL','http://127.0.0.1:3002/tgminiapp-ege').rstrip('/')
artifacts=Path('/workspace/scratch/qa-catalog-profile-simple');artifacts.mkdir(parents=True,exist_ok=True)
checks=[];errors=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for width in [320,390,820,1440]:
  ctx=browser.new_context(viewport={'width':width,'height':1000},has_touch=True)
  page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base+'/#catalog?exam=ОГЭ&subject=math&mode=number',wait_until='networkidle')
  catalog=page.get_by_role('region',name='Каталог заданий')
  expect(catalog.locator('.preparation-modes')).to_have_count(0)
  expect(catalog.locator('.variant-launch-card')).to_have_count(0)
  expect(catalog.locator('[data-catalog-number="10"]')).to_be_visible(timeout=30000)
  expect(catalog.get_by_role('button',name='Случайная практика · ОГЭ',exact=True)).to_be_visible()
  picker=catalog.locator('.course-picker').bounding_box();mode=catalog.locator('.catalog-mode-switch').bounding_box()
  assert 0<=mode['y']-picker['y']-picker['height']<80
  subject=catalog.get_by_label('Выберите предмет',exact=True)
  subject.select_option('russian');expect(subject).to_have_value('russian')
  catalog.get_by_role('button',name='ЕГЭ',exact=True).click();subject.select_option('math')
  catalog.get_by_role('button',name='База',exact=True).click();expect(catalog.locator('[data-catalog-number]')).to_have_count(21)
  catalog.get_by_role('button',name='Профиль',exact=True).click();expect(catalog.locator('[data-catalog-number]')).to_have_count(20)
  catalog.get_by_role('button',name='По теме',exact=True).click();expect(catalog.get_by_role('heading',name='Учебные темы',exact=True)).to_be_visible()
  catalog.get_by_role('button',name='По номеру',exact=True).click()
  for theme in ['light','dark']:
   page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
   page.wait_for_function('document.documentElement.scrollWidth<=innerWidth+1')
   page.screenshot(path=str(artifacts/f'catalog-{width}-{theme}.png'))
  page.goto(base+'/#profile',wait_until='networkidle')
  expect(page.get_by_role('heading',name='Данные на устройстве',exact=True)).to_have_count(0)
  expect(page.get_by_role('button',name='Удалить локальные данные',exact=True)).to_have_count(0)
  group=page.get_by_role('group',name='Повторное появление решённых заданий',exact=True)
  expect(group.get_by_role('button')).to_have_count(3)
  saved=page.evaluate("JSON.parse(localStorage.getItem('tochka-learning-v2'))")
  for label,hours in [('1 день',24),('1 неделя',168),('3 дня',72)]:
   group.get_by_role('button',name=label,exact=True).click()
   expect(group.get_by_role('button',name=label,exact=True)).to_have_attribute('aria-pressed','true')
   state=page.evaluate("JSON.parse(localStorage.getItem('tochka-learning-v2'))")
   assert state['repetitionHours']==hours and state['events']==saved['events'] and state['game']==saved['game']
  page.reload(wait_until='networkidle');expect(group.get_by_role('button',name='3 дня',exact=True)).to_have_attribute('aria-pressed','true')
  for theme in ['light','dark']:
   page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
   page.wait_for_function('document.documentElement.scrollWidth<=innerWidth+1')
   page.screenshot(path=str(artifacts/f'profile-{width}-{theme}.png'))
  checks.append(f'{width}px_both_themes_catalog_selection_modes_profile_buttons_persistence_no_overflow')
  ctx.close()
 browser.close()
assert not errors,errors
print(json.dumps({'checks':checks,'pageErrors':errors,'realSafari':False}))
