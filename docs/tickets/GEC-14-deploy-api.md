# GEC-14. Деплой API и подключение фронта

Спека: [04](../specs/04-deploy-and-delivery.md), «Деплой», этап 2. Зависимости: GEC-10, GEC-13.

## Задача

Опубликовать API с БД и переключить демо на него, сохранив фолбэк.

> Создание проекта Neon и проекта Vercel, ввод секретов — действия автора или по его подтверждению. Секреты в репозиторий не попадают.

## Сделать

- Neon: проект, pooled connection string.
- Проект Vercel для `apps/api`: `DATABASE_URL`, `DEMO_MODE=true`, `WEB_ORIGIN`; сборка включает `packages/shared` и `prisma generate`.
- `prisma migrate deploy` и сид против Neon.
- `apps/web/vercel.json`: rewrite `/api/:path*` → домен API (до SPA-rewrite).
- `VITE_DATA_SOURCE=api`, повторный деплой фронта.
- Если NestJS на Vercel Functions не заводится — API на Render (Dockerfile), остальное без изменений. Выбор зафиксировать в README.

## Готово, когда

- `https://<web>/api/v1/health` → ok.
- Демо показывает индикатор источника «API»; счёт скачивается через API.
- При намеренно сломанном адресе API (проверка на preview-деплое) страница переходит на статические данные с плашкой.
- Первый запрос после простоя укладывается в таймаут фолбэка или корректно фолбэчится.
- Шаги и команды записаны для README.
