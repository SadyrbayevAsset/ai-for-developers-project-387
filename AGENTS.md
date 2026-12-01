# Правила работы с проектом

## Контекст

Этот репозиторий (`SadyrbayevAsset/ai-for-developers-project-387`) — продолжение проекта «Календарь звонков» ([ai-for-developers-project-386](https://github.com/SadyrbayevAsset/ai-for-developers-project-386)). В него перенесены приложение, Dockerfile, тесты, линтеры, воркфлоу, AGENTS.md и настройки скиллов из исходного проекта. Ссылки на исходную спецификацию и решения первого проекта сохранены в `README.md`.

## Стек

- Backend: Node.js + Fastify + TypeScript
- Frontend: React + Vite + TypeScript + Tailwind CSS + shadcn/ui
- API-контракт: TypeSpec
- Клиентский SDK: openapi-typescript
- Тесты: Vitest
- Линтер: ESLint
- Менеджер пакетов: npm
- CI: GitHub Actions

## Устройство проекта

```
.
├── backend/        # Fastify API
├── frontend/       # React SPA
├── typespec/       # TypeSpec-контракт и генерация OpenAPI
├── scripts/        # Вспомогательные скрипты
├── .github/workflows/ci.yml
├── .husky/         # Git-хуки
├── .nvmrc          # Версия Node.js
└── package.json    # Корневые npm-скрипты
```

## Команды

```bash
npm run install:all  # Установить зависимости во всех пакетах
npm run dev          # Запустить backend и frontend в режиме разработки
npm run build        # Собрать typespec, backend и frontend
npm run test         # Запустить тесты
npm run lint         # Запустить линтеры
npm run typecheck    # Проверить типы
npm run check        # Запустить lint, typecheck и test
```

## GitHub Agent

В репозитории настроен OpenCode GitHub App. Воркфлоу `.github/workflows/opencode.yml` запускается на новые комментарии в issues и pull request review comments.

### Вызов

- Action: `anomalyco/opencode/github@latest`.
- Команды: `/oc`, `/opencode`.
- Автор: только владелец репозитория (`SadyrbayevAsset`).
- Боты игнорируются.
- Секреты: `OPENCODE_API_KEY` и `GITHUB_TOKEN`.

### Доступные скиллы

- `to-spec` — оформить спецификацию по обсуждению.
- `to-tickets` — разбить спецификацию на тикеты в GitHub Issues.
- `implement-spec` — реализовать согласованные тикеты.

Скиллы находятся в `.agents/skills/`. Настройки трекера — в `docs/agents/`.

### Права и ограничения

- `contents: read`, `id-token: write`, `issues: write`, `pull-requests: write`.
- `persist-credentials: false` у checkout.
- `external_directory: deny` в `opencode.json`.
- `timeout-minutes: 15`, `concurrency` по номеру issue/PR.

## Agent skills

### Issue tracker

Issues and specs live as GitHub issues in this repo. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `GLOSSARY.md` at the repo root and `docs/adr/` for decisions. See `docs/agents/domain.md`.

## Генерируемые артефакты

Следующие файлы генерируются из TypeSpec и не редактируются вручную:

- `openapi/openapi.yaml` — генерируется командой `npm run generate:typespec`.
- `frontend/src/generated/sdk.ts` — генерируется командой `npm run generate:sdk`.

Общая команда генерации: `npm run generate`.

CI повторяет генерацию и проверяет отсутствие изменений. Если сгенерированные файлы закоммичены, любой diff приводит к падению CI.

## Правила коммитов

Все коммиты оформляются по спецификации [Conventional Commits](https://www.conventionalcommits.org/).

Допустимые префиксы: `feat:`, `fix:`, `chore:`, `docs:`, `style:`, `refactor:`, `test:`, `build:`, `ci:`, `revert:`.

Примеры:

```
feat: add meeting type creation endpoint
fix: prevent overlapping bookings
docs: update README with setup instructions
```

Коммиты реализации должны ссылаться на закрываемый тикет:

```
feat: book a free slot (#7)
fix: reject overlapping bookings (#4)
```

Git-хуки запускают `npm run check` перед коммитом и проверяют формат сообщения.
