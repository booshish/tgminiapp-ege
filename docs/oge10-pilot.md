# Проверочная партия ОГЭ №10 — 5 декабря 2026

Три авторских задания из предварительно проверенной в чате партии добавлены через существующий JSONL intake и `releasePilot`. Условия сохранены; решения содержат основное вычисление и независимую проверку. Иллюстрации для этих задач не нужны. Материалы сборника не воспроизводятся.

| ID | Название | Ответ |
|---|---|---|
| `oge-math-count-ratio-20261205-light` | Световая инсталляция | 0,375 |
| `oge-math-count-ratio-20261205-models` | Каталог трёхмерных моделей | 0,37 |
| `oge-math-count-ratio-20261205-sequence` | Порядок показа заставок | 0,35 |

Модель: `oge-math-2027-draft`, ОГЭ, математика, №10, часть 1, краткий числовой ответ, 1 первичный балл по проектной конфигурации. Это **проект 2027**, не утверждённые официальные задания/критерии. Существующий контракт импорта: `oge-math-n10` / `oge-math-n10-original`. Точная редакционная ссылка в каждом Task: `editorialPrototypeId=oge36-n10-count-ratio`.

Использован прежний классификатор: «Вероятность → Случайные события → Равновозможные исходы», источник «Оригинальные задания „Точки“». Дублирующий subtype не создан.

## Контроль качества и сохранность

- Python проверяет числа из фактических условий: полный перебор одиночных исходов, дополнение и точное отношение сочетаний для случайной позиции. Проверяются оба сохранённых представления ответа. Внешняя экспертная сертификация не заявляется.
- JSONL: 3 найдено, 3 принято, 0 дубликатов, 0 отклонённых, 0 ожидающих review. Staging содержит принятый checkpoint, непроверенных кандидатов нет.
- Один новый hash-pinned immutable shard. Старые 202 shards не переписывались. В `oge10-pilot-release.json` сохранены их SHA256 и совокупный отпечаток 6279 прежних заданий.
- ЕГЭ профиль: 3603 номерных задания, добавлено **0**; пополнение приостановлено.
- `taskBankAvailable=false` сохраняется. В **существующем** `task-bank-availability.ts` отдельно разрешены только три ID этой партии. Каталог, номерные счётчики, темы, lazy matching и экранная проекция сессии учитывают это разрешение; старые прямые ссылки остаются закрыты. Пробники и прочие закрытые сценарии не включались.
- Редакторские/внутренние запросы к банку остаются полными; публичные запросы передают `publicOnly`. Парсер сохранений не менялся: исторические ID и черновики удерживаются, ограничивается только экранная проекция сессии.
- Проверка ответов, правила XP, подписки и экзаменационные модели не менялись.

## Воспроизводимая проверка

```sh
node --test scripts/test-oge10-pilot.mjs scripts/test-task-bank-availability.mjs scripts/test-task-taxonomy.mjs
node scripts/build-task-taxonomy.mjs --check
npm test
npm run lint
npm run typecheck
npm run build:pages
TOCHKA_QA_BASE_URL=http://127.0.0.1:3002/tgminiapp-ege python scripts/test-browser-oge10-pilot.py
```

Последняя команда рассчитана на уже запущенный HTTP-сервер production export. Она проверяет три ответа, формулы решений, тематику, одиночный lazy shard, пропуск/возврат/черновик/reload, отсутствие повторных событий и XP, ленту, скрытую старую ссылку, ширины 320/390/820/1440 и обе цветовые темы. Используется Chromium с мобильной touch-эмуляцией; физические iPhone/iPad и настоящий Safari не проверяются этим скриптом. Скриншоты находятся вне Git, в `/workspace/scratch/qa-oge10`.

Не повторять импорт уже принятой партии. Для продолжения сначала запустить тесты выше. Следующие номера и дополнительные задачи этим релизом не создаются. Дата/результат деплоя проверяются отдельно по ветке `gh-pages` и статусу GitHub Pages; успешная локальная сборка не является подтверждением публикации.

## Файлы партии

Проверки перед коммитом: полный набор **488/488**, lint, typecheck, `content:check`, taxonomy check и production `build:pages` — успешно. После итогового ограничения кнопок старых пробников повторены адресные тесты, production build (включая типы/lint) и все шесть браузерных сценариев — успешно. Ошибок страницы нет. В первом полном прогоне выявлены три устаревшие проверки фиксированного размера банка; они обновлены с сохранением строгой сверки старых ID/порядка и отдельно проверенными тремя добавлениями.

- `docs/oge10-pilot-release.json`
- `docs/oge10-pilot-review.json`
- `docs/oge10-pilot-verification.json`
- `docs/oge10-pilot.md`
- `docs/task-classification-map.json`
- `docs/task-classification-summary.md`
- `public/task-packages/oge-math-2027-draft-n10-338a35afd7ec0b63.json`
- `scripts/build-task-taxonomy.mjs`
- `scripts/original-oge10-pilot.mjs`
- `scripts/release-oge10-pilot.mjs`
- `scripts/test-browser-oge10-pilot.py`
- `scripts/test-oge10-pilot.mjs`
- `scripts/test-practice-performance.mjs`
- `scripts/test-task-bank-availability.mjs`
- `scripts/test-task-taxonomy.mjs`
- `scripts/test-variant-ui.mjs`
- `scripts/verify-oge10-pilot.py`
- `src/components/number-training-filters.tsx`
- `src/components/screens/catalog-screen.tsx`
- `src/components/study-app.tsx`
- `src/hooks/use-practice-session.ts`
- `src/hooks/use-task-packages.ts`
- `src/lib/content/task-taxonomy-data.ts`
- `src/lib/task-bank-availability.ts`
- `src/lib/task-package-index.ts`
- `src/lib/task-packages.ts`
- `src/lib/task-taxonomy.ts`
- `src/lib/tasks.ts`
