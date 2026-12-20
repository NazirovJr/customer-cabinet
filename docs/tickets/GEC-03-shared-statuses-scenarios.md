# GEC-03. Статусы и демо-сценарии

Спека: [01](../specs/01-domain-and-statuses.md), разделы от «Статусы заявки» до конца. Зависимости: GEC-02.

## Задача

Реализовать в `packages/shared` модель статусов и сценарии демонстрации.

## Сделать

- Словари для покупателя: название и описание каждого статуса заявки, оплаты, позиции.
- `ORDER_TRANSITIONS` и `canTransition(from, to, ctx)`; `offer_ready → fulfilment` только при `paid`.
- `buildTimeline(order)` → 5 шагов с состоянием `done | current | attention | upcoming | cancelled` и датой из `events`.
- `deriveNextAction(order)` → `answer_manager | pay_invoice | none` с текстами «что сейчас» и «что дальше».
- `SCENARIOS` (id, название для панели) и `applyScenario(base, id)` для шести сценариев из таблицы спеки, включая согласованные `events`.

## Готово, когда

Тесты подтверждают:

- Для каждого сценария результат проходит Zod-схему `Order` и `assertOrderInvariants`.
- `offer-partial` даёт те же позиции и итог, что `baseOrder`.
- `received` — ни одной цены, счёта нет; `clarification` — действие `answer_manager`; `offer-partial` — `pay_invoice`; `paid`, `completed` — `none`.
- В `paid` и `completed` итог 13 178 600, позиция 10 — `unavailable`, `isFinal true`.
- Недопустимые переходы (`received → fulfilment`, `offer_ready → fulfilment` без оплаты, `completed → cancelled`) отклоняются.
- `applyScenario` не мутирует аргумент.
