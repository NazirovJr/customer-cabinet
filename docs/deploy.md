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

После работы уберите строку из сессии: `Remove-Item Env:DIRECT_URL`.

bash: `DIRECT_URL='...' npm run db:migrate:deploy && DIRECT_URL='...' npm run db:seed`.

Сид идемпотентен: заявка 853933 пересоздаётся целиком. Проверка: запустите `npm run db:seed` два раза подряд, оба раза сообщение «Сид: заявка …», в Neon (SQL Editor) `select count(*) from "Order"` остаётся равным 1.

## 3. Проект Vercel `customer-cabinet-api`

- Root Directory: `apps/api`.
- Обязательно: Settings → Build and Deployment → Root Directory → включить «Include source files outside of the Root Directory in the Build Step» (по умолчанию включено, но проверьте; нужен для `packages/shared` и общего `node_modules`).
- Версия Node: `engines.node` в `apps/api/package.json` и `apps/web/package.json` равен `22.x` (без этого Vercel берёт последнюю major); в Settings → Node.js Version тоже 22.x. Локально и в CI Node 22 (`.nvmrc`).
- Framework Preset: Other (в `apps/api/vercel.json` стоит `framework: null`); install, build и регион берутся из `vercel.json`.
- Environment Variables (Production и Preview):

| Переменная | Значение |
|---|---|
| `DATABASE_URL` | pooled строка Neon |
| `DEMO_MODE` | `true` |
| `WEB_ORIGIN` | origin фронта, например `https://customer-cabinet-sand.vercel.app` (нужен только для прямых запросов; через rewrite CORS не требуется) |

`DIRECT_URL` в Vercel не нужен: миграции в рантайме не выполняются.

Деплой запустится по git push. Проверка:

```bash
curl https://<api>/api/v1/health                       # {"status":"ok","db":"ok"}
curl https://<api>/api/v1/orders/demo-853933
curl -OJ https://<api>/api/v1/orders/demo-853933/invoice
```

`503` на health значит, что БД недоступна (проверьте `DATABASE_URL` и что строка pooled).

### Чек-лист первого деплоя

Смотрите Deployments → Build Logs и Runtime Logs.

| Симптом | Что делать |
|---|---|
| Build: `Cannot find module '@gector/shared'` или нет `packages/shared` | не включена опция «Include source files outside of the Root Directory»; проверьте, что `installCommand` из `vercel.json` выполнился (`npm ci` в корне) |
| Runtime: `Cannot find module '../dist/serverless.bundle'` или `.../generated/prisma/client` | `buildCommand` не отработал или `includeFiles` не сработал; смотрите, прошёл ли `prisma generate` и `nest build` и сборка бандла (`scripts/bundle-serverless.mjs`) в Build Logs |
| Runtime: `ERR_REQUIRE_ESM` | Vercel не загружает ESM-пакеты NestJS 12 через `require()`; функция должна подключать `dist/serverless.bundle.js` (собирает esbuild), а не `dist/serverless.js` |
| Build: ошибка про Output Directory | в `apps/api/public` должен быть `.gitkeep` (закоммичен) |
| 404 от Nest на `/api/v1/health` (в теле `Cannot GET ...`) | потерян путь: rewrite должен быть `/:path*` → `/api?__path=:path*`, Framework Preset должен быть Other |
| 500 `FUNCTION_INVOCATION_FAILED` | Runtime Logs: отсутствует `DATABASE_URL` (env валидируется при старте), версия Node (нужна 22.x), нехватка файлов |
| 503 `SERVICE_UNAVAILABLE` на health | БД недоступна: проверьте `DATABASE_URL` (pooled, `sslmode=require`) и что миграции применены |
| 404 на `/orders/demo-853933` при живой БД | не выполнен сид |

## 4. Связка с фронтом

1. Подставьте домен API: `npm run set-api-domain -- https://customer-cabinet-api.vercel.app` (принимает только https origin без пути; правит единственный rewrite `/api/:path*` в `apps/web/vercel.json`; `vercel.json` не поддерживает env в rewrites). Закоммитьте.
2. Rewrite `/api/*` стоит раньше SPA-rewrite, браузер ходит на свой origin, CORS не нужен.
3. Проверьте `https://<web>/api/v1/health`.
4. Режим фронта задаёт `build.env.VITE_DATA_SOURCE` в `apps/web/vercel.json` (сейчас `api`); после push Vercel пересоберёт фронт. Индикатор источника покажет «API».
5. Проверка фолбэка: на preview-деплое сломайте домен в rewrite, страница должна перейти на статические данные с плашкой.

## Откат на мок

Поменяйте `VITE_DATA_SOURCE` на `static` в `apps/web/vercel.json` и отправьте коммит (или сразу `?source=static` в ссылке). Остальное менять не нужно.

## Холодный старт и ограничения

- Первый запрос после простоя поднимает Nest и подключение к Neon (секунды); таймаут фолбэка фронта должен это покрывать, иначе страница корректно уйдёт на статику.
- Пул `pg`: 5 соединений на инстанс, таймаут подключения 5 с; через pooler Neon (pgbouncer, transaction mode) адаптер `@prisma/adapter-pg` работает без доп. параметров.
- Throttler хранит счётчики в памяти инстанса: между инстансами они не суммируются.
- Swagger `/api/docs` и helmet работают как локально; `trust proxy` включён.
- Лимит бандла функции 250 МБ.

## Запасной вариант: Render

Если Vercel не взлетит: Web Service из Dockerfile (`npm ci`, `npm run build -w @gector/api`, старт `node apps/api/dist/main.js`, `PORT` задаёт Render), те же `DATABASE_URL`, `DEMO_MODE`, `WEB_ORIGIN`. Обёртка `api/index.js` и `apps/api/vercel.json` не нужны; в rewrite фронта подставляется домен Render.
