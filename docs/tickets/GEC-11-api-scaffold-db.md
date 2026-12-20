# GEC-11. Каркас API, схема, сид

Спека: [03](../specs/03-backend.md), «Стек», «Структура», «Схема данных». Зависимости: GEC-03.

## Задача

Создать `apps/api` на NestJS с Prisma и наполнить БД учебной заявкой.

## Сделать

- Сначала сверить актуальную документацию Prisma и NestJS (конфигурация, генерация клиента, подключение к Neon).
- NestJS-приложение, глобальный префикс `/api/v1`, `ConfigModule` с валидацией env, `helmet`, CORS по `WEB_ORIGIN`, throttler.
- `PrismaModule`/`PrismaService`, `schema.prisma` по спеке, первая миграция.
- `docker-compose.yml` в корне с Postgres; `.env.example`.
- `prisma/seed.ts`: покупатель, заявка 853933 из `baseOrder`, позиции, счёт, события; `accessTokenHash = sha256('demo-853933')`; перед записью — `assertOrderInvariants`. Сид идемпотентен.
- `GET /api/v1/health` с проверкой БД.
- Корневой `npm run dev:full`.

## Готово, когда

- `docker compose up -d` → миграция → сид → `GET /health` отвечает `{ status: 'ok', db: 'ok' }`.
- В БД одна заявка, 10 позиций, сумма `lineTotalKopecks` = 13 178 600, один счёт.
- Повторный сид не создаёт дублей.
- lint, typecheck, build проходят; корневая сборка учитывает `apps/api`.
