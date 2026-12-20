# 04. Монорепо, деплой и сдача

## Монорепо

```
apps/web          # Vite SPA
apps/api          # NestJS
packages/shared   # @gector/shared: схемы, статусы, суммы, сценарии, фикстуры
materials/        # исходные материалы задания
docs/             # спеки и тикеты
```

npm workspaces, Node 22. `packages/shared` собирается в `dist` (ESM + CJS + типы) через tsup; приложения зависят от него как от workspace-пакета.

Корневые скрипты:

| Команда | Что делает |
|---|---|
| `npm run dev` | фронт в статическом режиме — без БД и API |
| `npm run dev:full` | Postgres в Docker + API + фронт в режиме `api` |
| `npm run build` | shared → api, web |
| `npm run lint`, `typecheck`, `test`, `e2e` | проверки по всем пакетам |

`.gitignore` с первого коммита: `node_modules`, `dist`, `.env*` (кроме `.env.example`), `.claude/`, `.serena/`, `.vercel`.

Коммиты — от имени автора, без `Co-Authored-By` и иных следов ИИ-авторства. Использование AI описывается в README, как требует brief.

## CI

GitHub Actions на push и PR: install → lint → typecheck → unit → build → Playwright (статический режим).

## Деплой

### Этап 1 — фронт (делаем рано)

Проект Vercel `gector-web`, Root Directory `apps/web`, `VITE_DATA_SOURCE=static`. После этого у задания уже есть рабочая публичная ссылка; всё остальное — улучшения.

### Этап 2 — API и БД

1. Neon: проект, база, pooled connection string.
2. Проект Vercel `gector-api`, Root Directory `apps/api`. Переменные: `DATABASE_URL`, `DEMO_MODE=true`, `WEB_ORIGIN`.
3. `prisma migrate deploy` и сид против Neon.
4. В `apps/web/vercel.json` — rewrite `/api/:path*` на домен API: фронт ходит на свой origin, CORS в проде не нужен.
5. `VITE_DATA_SOURCE=api`, повторный деплой фронта. Автофолбэк остаётся включён.

#### Решение по запуску NestJS на Vercel (GEC-14)

У Vercel есть нативная поддержка NestJS: `src/main.ts` с `app.listen()` собирается в одну функцию без настройки ([документация](https://vercel.com/docs/frameworks/backend/nestjs)). Выбрана serverless-обёртка:

- PDF счёта и сгенерированный Prisma-клиент должны гарантированно попасть в функцию; `includeFiles` в `vercel.json` ([functions](https://vercel.com/docs/project-configuration/vercel-json#functions)) задаётся для конкретного файла функции, а у нативного пресета путь к функции не определён в документации.
- Prisma-клиент и DI Nest требуют `emitDecoratorMetadata`, которого нет в esbuild: на Vercel запускается уже собранный `nest build`, а не TS.

Реализация: `apps/api/api/index.js` реэкспортирует `handler` из `dist/serverless.js` (`src/serverless.ts`: приложение создаётся один раз на инстанс, без `listen`, express-адаптер). `apps/api/vercel.json`: `framework: null` (отключает пресет NestJS), `outputDirectory: "public"` (для пресета Other без неё Vercel раздаёт корень проекта, [доку](https://vercel.com/docs/builds/configure-a-build#output-directory); в `public` лежит `.gitkeep`), `rewrites` `/:path*` → `/api?__path=:path*`, `includeFiles: {dist,assets}/**`, `regions: ["fra1"]` (рядом с Neon `eu-central-1`), `maxDuration: 30`. Пошаговая инструкция: [deploy.md](../deploy.md).

Сохранение пути при rewrite: в [документации заголовков запроса](https://vercel.com/docs/headers/request-headers) нет заголовка с исходным путём (есть только host, x-forwarded-*, x-vercel-id и геозаголовки), поэтому путь передаётся в query: rewrite `/:path*` → `/api?__path=:path*`, а `restoreUrl` в `src/serverless.ts` возвращает `req.url` (остальные query сохраняются). Ошибка инициализации приложения даёт 503 в едином формате, кеш сбрасывается. Node зафиксирован как `22.x` в `engines`.

Связка фронта: `vercel.json` не поддерживает переменные окружения в rewrites, поэтому домен API подставляется в `apps/web/vercel.json` один раз командой `npm run set-api-domain -- https://<домен-api>`. Пока стоит плейсхолдер (`*.invalid`), `VITE_DATA_SOURCE=static` и сайт работает на моке.

Ограничения serverless: throttler хранит счётчики в памяти инстанса и между инстансами не суммирует (защита от злоупотреблений приблизительная; в проде Redis или Vercel Firewall); пул `pg` — до 5 соединений на инстанс через pooler Neon.

Запасной вариант, если NestJS на Vercel Functions не заведётся за разумное время: API на Render (Docker), остальное без изменений.

Vercel CLI, вход в аккаунты Vercel/Neon и создание публичного репозитория GitHub выполняет или подтверждает автор — это действия от его имени.

## README (обязательные разделы)

1. Ссылки: демо, репозиторий; ссылки на отдельные сценарии.
2. Что реализовано — кратко, со скриншотом.
3. Статусы: таблица, схема переходов, обоснование, разделение обработки и оплаты.
4. Как показаны неподобранная позиция и неокончательный итог; допущение про отдельный счёт.
5. Стек и почему он выбран.
6. Локальный запуск: быстрый (статический мок) и полный (API + БД).
7. Воспроизводимые шаги публикации.
8. Бэкенд: что реализовано и зачем; архитектура для продакшена (хранение, API, права, счета).
9. Ограничения прототипа.
10. Что можно было сделать лучше, но мы остались в рамках ТЗ (таблица из спеки 00).
11. Использование AI.

## Приёмка перед сдачей

- [x] Демо открывается по HTTPS без входа (проверено запросом без cookies и в браузере); проверено с реального телефона.
- [x] Номер 853933, реквизиты плательщика, пометка об учебных данных.
- [x] 10 позиций, «подобрано 9 из 10», итог 131 786 ₽, пояснение о возможном изменении.
- [x] У позиции 10 нет «0 ₽», она не выглядит ошибкой.
- [x] Каждая строка: название покупателя и поставщика, кол-во, единица, цена, сумма, срок.
- [x] Все 6 сценариев переключаются; обработка и оплата читаются раздельно; видно, нужно ли действие.
- [x] Счёт скачивается: файл с сайта и из API побайтно совпадает с учебным PDF (79 481 байт); скачивание проверено и на реальном телефоне.
- [x] 375 px (e2e, проект mobile) и 1440+ px (браузер): нет горизонтальной прокрутки, длинные названия читаются.
- [x] При выключенном API страница работает на статических данных.
- [x] Репозиторий доступен проверяющему, CI зелёный, README полон.
