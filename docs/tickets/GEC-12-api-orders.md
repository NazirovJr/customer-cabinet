# GEC-12. Эндпоинт заявки и доступ

Спека: [03](../specs/03-backend.md), «API», «Доступ», «Демо-модуль». Зависимости: GEC-11.

## Задача

Отдавать заявку по токену в формате общего контракта.

## Сделать

- `OrderAccessGuard`: sha256 токена → поиск по `accessTokenHash` → заявка в запросе; иначе `404 ORDER_NOT_FOUND`.
- `GET /orders/:token`: маппер Prisma → `Order` из `@gector/shared`; ответ проверяется Zod-схемой перед отправкой.
- Демо-модуль: при `DEMO_MODE=true` параметр `?scenario=` накладывает `applyScenario`; неизвестный id → `400 UNKNOWN_SCENARIO`. БД не изменяется.
- Единый фильтр ошибок `{ statusCode, code, message }`.
- Swagger на `/api/docs`.

## Готово, когда

E2E-тесты (supertest) подтверждают:

- верный токен → 200, тело проходит схему `Order`, `calcTotals` даёт 13 178 600 и 9 из 10;
- неверный токен → 404 с `ORDER_NOT_FOUND`;
- `?scenario=paid` → статус `fulfilment`, оплата `paid`; повторный запрос без параметра возвращает исходное состояние;
- `?scenario=nope` → 400;
- при `DEMO_MODE=false` параметр игнорируется.

Фронт в режиме `api` (`npm run dev:full`) показывает ту же страницу, что в статическом режиме.
