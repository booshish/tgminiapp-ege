"""Real pilot UI, public bank isolation and the existing answer/draft engine."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base=os.environ.get('TOCHKA_QA_BASE_URL','http://127.0.0.1:3002').rstrip('/')
root=Path(__file__).resolve().parents[1]
tasks=[t for f in (root/'public/task-packages').glob('*.json') for t in json.loads(f.read_text()) if t['id'].startswith('oge-math-count-ratio-20261205-')]
assert len(tasks)==3
artifacts=Path('/workspace/scratch/qa-oge10');artifacts.mkdir(exist_ok=True,parents=True)
errors=[];checks=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':820,'height':1180},is_mobile=True,has_touch=True)
    page=context.new_page();page.on('pageerror',lambda e: errors.append(str(e)))
    requests=[];page.on('request',lambda r:requests.append(r.url) if '/task-packages/' in r.url else None)
    def visit(hash):
        page.goto(base+'/#'+hash,wait_until='networkidle')
        expect(page.locator('#main-content[aria-busy="false"]')).to_be_visible(timeout=30000)
    def route(task):
        return 'tasks?exam=ОГЭ&subject=math&mode=number&number=10&task='+task['id']
    visit('catalog?exam=ОГЭ&subject=math&mode=number')
    expect(page.locator('[data-catalog-number="10"]')).to_contain_text('Задач: 3')
    expect(page.locator('[data-catalog-number="9"]')).to_be_disabled()
    for button in page.get_by_role('button',name='Начать вариант',exact=True).all():
        expect(button).to_be_disabled()
    assert not requests
    page.locator('[data-catalog-number="10"]').click()
    expect(page.locator('#task-answer')).to_be_visible()
    expect(page.get_by_text('Тема: Вероятность',exact=True)).to_be_visible()
    assert len(requests)==1,requests
    expect(page.locator('.number-filter-count')).to_contain_text('3 из 3')
    page.get_by_role('button',name='Выбрать тему').click()
    page.get_by_label('Тема заданий',exact=True).select_option('math-topic-d958bcca6b73')
    expect(page.locator('#task-answer')).to_be_visible()
    page.get_by_role('button',name='Закрыть выбор темы',exact=True).click()
    checks.append('catalogue_and_topics_only_three_pilot_tasks_one_lazy_shard')
    # Draft and skip are separate from validation/events.
    visit(route(tasks[0]));page.locator('#task-answer').fill('черновик')
    before=page.evaluate("localStorage.getItem('tochka-learning-v2')")
    page.get_by_role('button',name='Пропустить / Следующее',exact=True).click()
    page.get_by_role('button',name='Предыдущее задание',exact=True).click()
    expect(page.locator('#task-answer')).to_have_value('черновик')
    assert page.evaluate("localStorage.getItem('tochka-learning-v2')")==before
    page.reload(wait_until='networkidle');expect(page.locator('#task-answer')).to_have_value('черновик')
    checks.append('skip_back_reload_preserve_draft_without_answer_or_XP')
    page.get_by_label('Скрыть решённые',exact=True).uncheck()
    for task in tasks:
        visit(route(task))
        expect(page.locator('.task-prompt')).to_contain_text(task['prompt'])
        page.locator('#task-answer').fill(task['answerDisplay'])
        page.get_by_role('button',name='Проверить ответ',exact=True).click()
        expect(page.locator('.task-verdict-correct')).to_be_visible()
        page.get_by_role('button',name='Посмотреть решение',exact=True).click()
        expect(page.locator('#task-solution')).to_be_visible()
        assert not page.locator('.katex-error').count()
    ledger=page.evaluate("JSON.parse(localStorage.getItem('tochka-learning-v2'))")
    page.reload(wait_until='networkidle');expect(page.locator('.task-verdict-correct')).to_be_visible()
    restored=page.evaluate("JSON.parse(localStorage.getItem('tochka-learning-v2'))")
    assert ledger['events']==restored['events'] and ledger['game']==restored['game']
    checks.append('three_correct_answers_rendered_solutions_no_duplicate_rewards_on_reload')
    for width in [320,390,820,1440]:
        page.set_viewport_size({'width':width,'height':1000})
        for theme in ['light','dark']:
            page.evaluate('(theme)=>document.documentElement.dataset.theme=theme',theme)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,theme)
            page.screenshot(path=str(artifacts/f'{width}-{theme}.png'),full_page=True)
    checks.append('phone_tablet_desktop_both_theme_styles_no_overflow')
    page.get_by_role('button',name='Лента',exact=True).click()
    expect(page.locator('.practice-feed')).to_be_visible()
    checks.append('feed_remains_available')
    visit('tasks?exam=ОГЭ&subject=math&mode=number&number=10&task=probability-balls')
    expect(page.get_by_role('heading',name='Банк заданий временно недоступен')).to_be_visible()
    assert not page.locator('.task-prompt').count()
    checks.append('legacy_direct_link_stays_hidden')
    assert not errors,errors
    browser.close()
print(json.dumps({'checks':checks,'pageErrors':errors,'tasks':len(tasks),'realSafari':False},ensure_ascii=False))
