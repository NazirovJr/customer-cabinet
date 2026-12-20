# GEC-01. Каркас монорепо

Спека: [04](../specs/04-deploy-and-delivery.md). Зависимости: нет.

## Задача

Инициализировать git-репозиторий и монорепо на npm workspaces.

## Сделать

- `git init`, ветка `main`.
- `.gitignore`: `node_modules`, `dist`, `.env*` (кроме `.env.example`), `.claude/`, `.serena/`, `.vercel`, отчёты Playwright.
- Корневой `package.json`: workspaces `apps/*`, `packages/*`; `engines.node >= 22`; скрипты `dev`, `dev:full`, `build`, `lint`, `typecheck`, `test`, `e2e` (заглушки допустимы там, где пакетов ещё нет).
- `tsconfig.base.json` (strict), ESLint (flat config) и Prettier на весь репозиторий, `.editorconfig`, `.nvmrc`.
- Пустые пакеты `packages/shared` (`@gector/shared`, сборка tsup в ESM + CJS + d.ts, Vitest) с одним тестом-заглушкой.
- `.github/workflows/ci.yml`: install → lint → typecheck → test → build.

## Готово, когда

- `npm install && npm run lint && npm run typecheck && npm test && npm run build` проходят с нуля.
- `materials/` и `docs/` в репозитории, `.claude/` и `.serena/` — нет.
- Первый коммит без `Co-Authored-By`.
