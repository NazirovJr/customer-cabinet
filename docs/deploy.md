# Деплой API (Vercel + Neon)

Действия автора: код репозитория готов, аккаунты, проекты и секреты — вручную. Решение и обоснование: [спека 04](specs/04-deploy-and-delivery.md#решение-по-запуску-nestjs-на-vercel-gec-14).

## 1. Neon

1. Создайте проект Neon, регион `AWS Europe (Frankfurt) eu-central-1`.
2. В Connect скопируйте две строки:
   - **pooled** (хост с `-pooler`) → `DATABASE_URL` для рантайма;
   - **direct** (без `-pooler`) → `DIRECT_URL` для миграций и сида.

## 2. Миграции и сид (локально, не в функции)

Из корня репозитория, строки подставьте свои (в репозиторий они не попадают).

PowerShell:

```powershell
$env:DIRECT_URL = '<direct строка Neon>'
npm run db:migrate:deploy
npm run db:seed
```

bash: `DIRECT_URL='...' npm run db:migrate:deploy && DIRECT_URL='...' npm run db:seed`.

Сид идемпотентен: заявка 853933 пересоздаётся целиком, повторный запуск дублей не создаёт.

## 3. Проект Vercel `gector-api`

- Root Directory: `apps/api`. В Settings → General включите «Include source files outside of the Root Directory in the Build Step» (нужен `packages/shared` и общий `node_modules`).
- Framework Preset: Other (в `apps/api/vercel.json` стоит `framework: null`); install, build и регион берутся из `vercel.json`.
- Environment Variables (Production и Preview):

| Переменная | Значение |
|---|---|
| `DATABASE_URL` | pooled строка Neon |
| `DEMO_MODE` | `true` |
| `WEB_ORIGIN` | origin фронта, например `https://gector-web.vercel.app` (нужен только для прямых запросов; через rewrite CORS не требуется) |
| `NODE_ENV` | `production` (Vercel ставит сам) |

`DIRECT_URL` в Vercel не нужен: миграции в рантайме не выполняются.

Деплой запустится по git push. Проверка:

```bash
curl https://<api>/api/v1/health                       # {"status":"ok","db":"ok"}
curl https://<api>/api/v1/orders/demo-853933
curl -OJ https://<api>/api/v1/orders/demo-853933/invoice
```

`503` на health значит, что БД недоступна (проверьте `DATABASE_URL` и что строка pooled).

## 4. Связка с фронтом

1. Подставьте домен API: `npm run set-api-domain -- https://<домен-api>` (правит единственный rewrite `/api/:path*` в `apps/web/vercel.json`; `vercel.json` не поддерживает env в rewrites). Закоммитьте.
2. Rewrite `/api/*` стоит раньше SPA-rewrite, браузер ходит на свой origin, CORS не нужен.
3. Проверьте `https://<web>/api/v1/health`.
4. В проекте `gector-web` задайте `VITE_DATA_SOURCE=api`, передеплойте фронт. Индикатор источника покажет «API».
5. Проверка фолбэка: на preview-деплое сломайте домен в rewrite, страница должна перейти на статические данные с плашкой.

## Откат на мок

Верните `VITE_DATA_SOURCE=static` в `gector-web` и передеплойте (или сразу `?source=static` в ссылке). Остальное менять не нужно.

## Холодный старт и ограничения

- Первый запрос после простоя поднимает Nest и подключение к Neon (секунды); таймаут фолбэка фронта должен это покрывать, иначе страница корректно уйдёт на статику.
- Пул `pg`: 5 соединений на инстанс, таймаут подключения 5 с; через pooler Neon (pgbouncer, transaction mode) адаптер `@prisma/adapter-pg` работает без доп. параметров.
- Throttler хранит счётчики в памяти инстанса: между инстансами они не суммируются.
- Swagger `/api/docs` и helmet работают как локально; `trust proxy` включён.
- Лимит бандла функции 250 МБ.

## Запасной вариант: Render

Если Vercel не взлетит: Web Service из Dockerfile (`npm ci`, `npm run build -w @gector/api`, старт `node apps/api/dist/main.js`, `PORT` задаёт Render), те же `DATABASE_URL`, `DEMO_MODE`, `WEB_ORIGIN`. Обёртка `api/index.js` и `apps/api/vercel.json` не нужны; в rewrite фронта подставляется домен Render.
