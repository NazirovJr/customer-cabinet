# GEC-13. Эндпоинт счёта

Спека: [03](../specs/03-backend.md), «API», «Счёт». Зависимости: GEC-12.

## Задача

Отдавать PDF счёта после проверки доступа к заявке.

## Сделать

- `InvoiceStorage` (интерфейс) + `LocalInvoiceStorage`, читающий `apps/api/assets/invoices/invoice-demo.pdf` по `Invoice.storageKey` (имя файла); каталог переопределяется `INVOICE_ASSETS_DIR`. Файл должен попадать в сборку и в бандл serverless-функции.
- `GET /orders/:token/invoice` под `OrderAccessGuard`: `Content-Type: application/pdf`, `Content-Disposition: attachment; filename*=UTF-8''…`, `Content-Length`, `Cache-Control: private`.
- Счёта нет (в БД или в выбранном `?scenario=`) → `409 INVOICE_NOT_ISSUED`.
- `ApiOrderRepository.getInvoiceUrl` на фронте указывает на этот эндпоинт.

## Готово, когда

- E2E: 200 с верными заголовками, тело начинается с `%PDF`, размер совпадает с исходным файлом; неверный токен → 404; `?scenario=received` → 409.
- В режиме `api` кнопка на фронте скачивает файл с кириллическим именем.

## Заметка для GEC-14

На Vercel PDF не трассируется автоматически: в конфигурации функции нужен `includeFiles` (например `apps/api/assets/**` или `apps/api/dist/assets/**`) либо `INVOICE_ASSETS_DIR` на включённый каталог.
