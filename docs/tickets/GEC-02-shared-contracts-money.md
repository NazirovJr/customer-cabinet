# GEC-02. Контракты, фикстура, деньги

Спека: [01](../specs/01-domain-and-statuses.md), разделы «Сущности», «Деньги и итог». Зависимости: GEC-01.

## Задача

В `packages/shared` описать контракт заявки и расчёт сумм.

## Сделать

- Zod-схемы и выведенные типы: `Order`, `OrderItem`, `Invoice`, `Payer`, `Manager`, `Clarification`, `OrderEvent`, enum-ы статусов.
- Схема исходного формата (`materials/order.json`) и адаптер `fromRawOrder(raw) → Order` (`unpaid` + счёт → `awaiting_payment`; демо-менеджер и демо-даты).
- Фикстура `baseOrder`: копия `materials/order.json` внутри пакета, прогнанная через адаптер.
- `calcTotals(items)` → `{ pricedCount, totalCount, pricedTotalKopecks, isFinal }`.
- `assertOrderInvariants(order)` — три инварианта из спеки.
- `formatMoney(kopecks)` (`ru-RU`, без нулевых копеек, неразрывные пробелы), `plural(n, forms)`.

## Готово, когда

Тесты Vitest подтверждают:

- `calcTotals(baseOrder.items)` → `pricedCount 9`, `totalCount 10`, `pricedTotalKopecks 13178600`, `isFinal false`.
- `quantity × unitPriceKopecks === lineTotalKopecks` для всех оценённых строк фикстуры.
- `formatMoney(13178600)` → `131 786 ₽`; `formatMoney(203850)` → `2 038,50 ₽`.
- Позиция с `null`-ценой не даёт вклада в итог и не превращается в 0 при адаптации.
- Пакет собирается, типы экспортируются.
