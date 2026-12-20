# 03. Бэкенд

Назначение в прототипе: показать, как кабинет получает заявку и счёт из реального хранилища с проверкой прав. API — только на чтение. Фронт работает и без него.

## Стек

NestJS 12 (пакеты ESM-only, приложение остаётся CommonJS на Node 22.12+), Prisma 7 (генератор `prisma-client` в `src/generated/prisma`, driver adapter `@prisma/adapter-pg`, конфигурация CLI в `prisma.config.ts`), PostgreSQL (Neon в проде, Docker локально), Zod-схемы из `@gector/shared` для контракта ответа, Swagger (`/api/docs`), Vitest + supertest (Jest не грузит ESM-пакеты Nest 12 на Node ниже 24.9).

Подключение к БД: рантайм использует `DATABASE_URL` (для Neon — pooled, хост с `-pooler`), Prisma CLI (migrate, seed) — `DIRECT_URL` (прямая строка), при её отсутствии `DATABASE_URL`.

> Перед реализацией сверить актуальную документацию Prisma (конфигурация, driver adapters для Neon) и деплоя NestJS на Vercel — версии мажорные, детали могли измениться.

## Структура `apps/api`

```
src/
  main.ts
  app.module.ts
  prisma/         # PrismaModule, PrismaService
  orders/         # controller, service, guard, mapper (Prisma → контракт)
  invoices/       # controller, service, хранилище файла
  demo/           # наложение сценария (только при DEMO_MODE=true)
  health/
prisma/
  schema.prisma
  migrations/
  seed.ts
assets/
  invoices/invoice-demo.pdf   # ключ Invoice.storageKey = имя файла
```

## Схема данных

```prisma
model Customer {
  id      String  @id @default(cuid())
  name    String
  inn     String
  kpp     String
  address String
  email   String
  orders  Order[]
}

model Order {
  id              String   @id @default(cuid())
  number          String   @unique
  accessTokenHash String   @unique      // sha256 токена из ссылки
  status          OrderStatus
  paymentStatus   PaymentStatus
  currency        String   @default("RUB")
  customerId      String
  customer        Customer @relation(fields: [customerId], references: [id])
  items           OrderItem[]
  invoices        Invoice[]
  events          OrderEvent[]
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

model OrderItem {
  id               String  @id @default(cuid())
  orderId          String
  order            Order   @relation(fields: [orderId], references: [id])
  position         Int
  clientName       String
  supplierName     String?
  supplierSku      String?
  quantity         Int
  unit             String
  unitPriceKopecks Int?
  lineTotalKopecks Int?
  shippingEta      String?
  status           ItemStatus
  note             String?
  @@unique([orderId, position])
}

model Invoice {
  id           String @id @default(cuid())
  orderId      String
  order        Order  @relation(fields: [orderId], references: [id])
  number       String @unique
  totalKopecks Int
  storageKey   String              // путь к файлу; в проде — ключ в S3
  filename     String
  issuedAt     DateTime
}

model OrderEvent {
  id         String   @id @default(cuid())
  orderId    String
  order      Order    @relation(fields: [orderId], references: [id])
  status     OrderStatus
  occurredAt DateTime
  @@index([orderId, occurredAt])
}
```

Enum-ы `OrderStatus`, `PaymentStatus`, `ItemStatus` совпадают с кодами из spec 01.

Сид создаёт покупателя, заявку 853933 в состоянии `offer-partial` из фикстуры `@gector/shared`, счёт и историю событий. Сид проверяет инварианты сумм и падает при расхождении. Демо-токен: `demo-853933`.

## API

Префикс `/api/v1`.

| Метод | Путь | Ответ |
|---|---|---|
| GET | `/orders/:token` | `Order` (контракт из shared). `?scenario=<id>` — наложение демо-сценария |
| GET | `/orders/:token/invoice` | PDF, `Content-Type: application/pdf`, `Content-Disposition: attachment` c `filename*=UTF-8''…` |
| GET | `/health` | `{ status: 'ok', db: 'ok' }` |

Ошибки — единый формат `{ statusCode, code, message }`:

- `404 ORDER_NOT_FOUND` — токена нет. Отдельно «нет прав» не сообщаем, чтобы не раскрывать существование заявок.
- `409 INVOICE_NOT_ISSUED` — счёт ещё не выставлен (в том числе в сценарии без счёта).
- `400 UNKNOWN_SCENARIO`.

## Доступ

- Токен из URL хешируется (sha256) и ищется по `accessTokenHash` — сырой токен в БД не хранится.
- `OrderAccessGuard` находит заявку по токену и кладёт её в запрос; контроллеры не принимают id заявки от клиента.
- Rate limit через `@nestjs/throttler`, `helmet`, CORS только для домена фронта и localhost.
- В прототипе токен демо-заявки публичен намеренно. В проде — см. раздел ниже.

## Демо-модуль

При `DEMO_MODE=true` параметр `?scenario=` накладывает `applyScenario` из shared на заявку из БД перед отдачей. БД не меняется — проверяющие не влияют друг на друга. При `DEMO_MODE=false` параметр игнорируется.

## Счёт

Файл лежит в `apps/api/assets/invoices/`, в `Invoice.storageKey` — только имя файла (не путь; защита от path traversal). Ассеты копируются в `dist/assets` через `nest-cli.json`; каталог можно переопределить переменной `INVOICE_ASSETS_DIR`. На Vercel файл не попадает в бандл автоматически — нужен `includeFiles` (см. GEC-14). `InvoiceStorage` — интерфейс с одной реализацией `LocalInvoiceStorage`; в проде заменяется на S3-совместимое хранилище.

## Тесты

E2E (supertest, тестовая БД или мок PrismaService): заявка по верному токену соответствует Zod-контракту и даёт итог 13 178 600; неверный токен → 404; счёт отдаёт PDF с верными заголовками; сценарий без счёта → 409; неизвестный сценарий → 400.

## Архитектура для продакшена (в README, не реализуем)

- **Хранение:** та же схема + `OrderItem` раздваивается на «строку заявки» и «предложения поставщиков» (несколько вариантов на строку), версии предложения, несколько счетов на заявку, `Payment`.
- **Источник данных:** учётная система — мастер. Синхронизация событиями (webhook/очередь) в read-модель кабинета; кабинет не пишет в учётную систему напрямую.
- **Права:** пользователи покупателя привязаны к организации (`Customer`), роли «просмотр / оплата»; сотрудники — отдельный контур. Вход по одноразовой ссылке на email или SSO. Ссылка с токеном остаётся как «гостевой» просмотр с ограниченным сроком жизни.
- **Счета:** PDF генерируются учётной системой, хранятся в S3, выдаются по короткоживущим подписанным ссылкам после проверки прав; скачивания логируются.
- **Статусы:** переходы валидируются на сервере той же таблицей из shared; каждое изменение пишется в `OrderEvent`; уведомления покупателю — на события «нужно уточнение» и «предложение готово».
