"""Isolated browsers: no modifications to real user storage or task packages."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
base=os.environ.get('TOCHKA_QA_BASE_URL','http://127.0.0.1:3003').rstrip('/')
ids=['oge-math-count-ratio-20261205-'+s for s in ['light','models','sequence']]
artifacts=Path('/workspace/scratch/qa-three-attempts');artifacts.mkdir(parents=True,exist_ok=True)
errors=[];checks=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    def open_task(page,id):
        page.goto(base+'/#tasks?exam=ОГЭ&subject=math&mode=number&number=10&task='+id,wait_until='networkidle')
        expect(page.locator('#task-answer')).to_be_visible(timeout=30000)
    def submit(page,value):
        page.locator('#task-answer').fill(value)
        page.get_by_role('button',name='Проверить ответ',exact=True).click()
    def state(page):return page.evaluate("JSON.parse(localStorage.getItem('tochka-learning-v2'))")
    for tries,width in [(1,1440),(2,390),(3,820)]:
        ctx=browser.new_context(viewport={'width':width,'height':1000},has_touch=True)
        page=ctx.new_page();page.on('pageerror',lambda e: errors.append(str(e)))
        open_task(page,ids[0])
        for n in range(tries-1):
            submit(page,str(91+n));expect(page.locator('.task-verdict-incorrect')).to_be_visible()
            page.reload(wait_until='networkidle');expect(page.locator('#task-answer')).to_be_visible()
        submit(page,'0,375');expect(page.locator('.task-verdict-correct')).to_be_visible()
        expect(page.get_by_text('Общая серия',exact=True)).to_be_visible()
        scale=page.get_by_role('progressbar',name='Шкала серии решённых задач').first
        expect(scale).to_have_attribute('aria-valuenow','1')
        page.get_by_role('button',name='Лента',exact=True).click()
        expect(scale).to_have_attribute('aria-valuenow','1')
        page.get_by_role('button',name='По одному',exact=True).click()
        expect(scale).to_have_attribute('aria-valuenow','1')
        before=state(page)
        assert len([e for e in before['events'] if e['taskId']==ids[0] and e['kind']=='answer_checked'])==tries
        page.reload(wait_until='networkidle')
        # A solved task can be hidden by the existing preference; expose it explicitly.
        if page.get_by_role('button',name='Показать решённые',exact=True).count():page.get_by_role('button',name='Показать решённые',exact=True).click()
        expect(page.locator('#task-answer')).to_have_attribute('readonly','')
        expect(scale).to_have_attribute('aria-valuenow','1')
        assert state(page)['game']['xpEvents']==before['game']['xpEvents']
        checks.append(f'correct_on_attempt_{tries}_reload_no_duplicate_XP_{width}px')
        ctx.close()
    ctx=browser.new_context(viewport={'width':820,'height':1100},has_touch=True)
    page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
    open_task(page,ids[0]);submit(page,'0.375');expect(page.locator('.task-verdict-correct')).to_be_visible()
    open_task(page,ids[1])
    for n in range(3):submit(page,str(81+n));expect(page.locator('.task-verdict-incorrect')).to_be_visible()
    expect(page.locator('#task-answer')).to_have_attribute('readonly','')
    expect(page.get_by_role('button',name='Проверить ответ',exact=True)).to_have_count(0)
    assert len([e for e in state(page)['events'] if e['taskId']==ids[1]])==3
    expect(page.get_by_role('progressbar',name='Шкала серии решённых задач').first).to_have_attribute('aria-valuenow','0')
    expect(page.get_by_role('button',name='Восстановить общую серию',exact=True)).to_be_visible()
    for width in [320,390,820,1440]:
        page.set_viewport_size({'width':width,'height':1000})
        for theme in ['light','dark']:
            page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
            # matchMedia/React and the existing sidebar transition settle after resize.
            page.wait_for_function('document.documentElement.scrollWidth<=innerWidth+1',timeout=5000)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,theme,page.evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll("main *")].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(-8).map(e=>({tag:e.tagName,cls:e.className,w:e.getBoundingClientRect().width,right:e.getBoundingClientRect().right}))})'))
            page.screenshot(path=str(artifacts/f'{width}-{theme}.png'),full_page=True)
    page.get_by_role('button',name='Лента',exact=True).click();page.get_by_role('button',name='По одному',exact=True).click()
    page.reload(wait_until='networkidle');expect(page.locator('#task-answer')).to_have_attribute('readonly','')
    assert len([e for e in state(page)['events'] if e['taskId']==ids[1]])==3
    checks.append('three_errors_terminal_across_feed_back_reload_and_all_sizes_themes')
    page.get_by_role('button',name='Восстановить общую серию',exact=True).click()
    expect(page.get_by_text('Общая серия восстановлена.',exact=True)).to_be_visible()
    expect(page.get_by_role('progressbar',name='Шкала серии решённых задач').first).to_have_attribute('aria-valuenow','1')
    assert len(state(page)['game']['overallStreakRecoveries'])==1
    assert state(page)['game']['overallStreakRecoveryPeriod']['used']==1
    page.reload(wait_until='networkidle');expect(page.get_by_role('button',name='Восстановить общую серию',exact=True)).to_have_count(0)
    assert len(state(page)['game']['overallStreakRecoveries'])==1
    open_task(page,ids[2]);page.locator('#task-answer').fill('черновик до пропуска')
    awards=state(page)['game']['xpEvents']
    page.get_by_role('button',name='Пропустить / Следующее',exact=True).click()
    expect(page.locator('#task-answer')).to_have_attribute('readonly','')
    assert state(page)['events'][-1]['skipped'] is True
    assert state(page)['game']['xpEvents']==awards
    page.get_by_role('button',name='Восстановить общую серию',exact=True).click()
    expect(page.get_by_text('Общая серия восстановлена.',exact=True)).to_be_visible()
    assert len(state(page)['game']['overallStreakRecoveries'])==2
    expect(page.get_by_text('Восстановления общей серии: 2 из 3 за период',exact=True)).to_be_visible()
    page.reload(wait_until='networkidle');open_task(page,ids[2]);expect(page.locator('#task-answer')).to_have_value('черновик до пропуска')
    expect(page.locator('#task-answer')).to_have_attribute('readonly','')
    assert len(state(page)['game']['overallStreakRecoveries'])==2
    checks.append('skip_error_preserves_draft_XP_and_overall_quota_survives_reload')
    assert not errors,errors
    ctx.close();browser.close()
print(json.dumps({'checks':checks,'pageErrors':errors,'realSafari':False},ensure_ascii=False))
