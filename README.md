# Construction Journal Backend (Nx)

Backend-first реализация тестового задания «Журнал работ на строительном объекте» на Nx monorepo.

## Stack
- Nx + pnpm
- Nest.js + TypeScript
- PostgreSQL
- Drizzle ORM + drizzle-kit
- tRPC + Zod
- Jest
- Docker Compose

## Why this stack
- Nx: готовность к fullstack monorepo и будущему `apps/web`.
- Nest.js: модульная backend-архитектура.
- PostgreSQL: надежная реляционная БД.
- Drizzle: type-safe ORM и прозрачный SQL-подход.
- tRPC: type-safe API и переиспользование типов на frontend.
- Zod: runtime-валидация + TS inference.
- Optimistic concurrency (`version`): простой и надежный способ обработки редких конфликтов редактирования.

## Project structure
- `apps/api/src/features/*` — feature-slice backend.
- `apps/api/src/trpc` — transport/роутинг tRPC.
- `apps/api/src/database` — schema, провайдер, seed.
- `drizzle/*` — SQL миграции.
- `apps/api/src/index.ts` — type-only экспорт `AppRouter` для будущего frontend.

## Main run scenario (submission)
Локальный PostgreSQL не нужен.

```bash
docker-compose up --build
```

Что происходит:
- поднимается контейнер `postgres`;
- поднимается контейнер `api`;
- внутри `api` применяются миграции и запускается seed;
- запускается backend;
- tRPC доступен на `http://localhost:3000/trpc`.

Важно: внутри Docker backend подключается к БД по host `postgres` (имя сервиса), а не `localhost`.

## Additional dev scenario
Если хочешь запускать API локально (вне контейнера):

```bash
docker-compose up -d postgres
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm serve:api
```

Для этого сценария `DATABASE_URL` обычно:

```env
DATABASE_URL=postgres://postgres:postgres@localhost:5432/worklog
```

## Commands
- `pnpm serve:api`
- `pnpm build:api`
- `pnpm test:api`
- `pnpm lint:api`
- `pnpm db:generate`
- `pnpm db:migrate`
- `pnpm db:studio`
- `pnpm db:seed`

## Demo-session
- Заголовок для protected процедур:
  - `x-demo-user-id: <uuid>`
- Public procedure:
  - `demoUsers.list`
- Demo users создаются seed-скриптом.

## tRPC API
- `demoUsers.list`
- `workTypes.list`
- `workTypes.create`
- `workTypes.update`
- `workTypes.disable`
- `workLogs.list`
- `workLogs.getById`
- `workLogs.create`
- `workLogs.update`
- `workLogs.delete`
- `workLogs.status`

## DB schema
- `demo_users`
- `work_types` (case-insensitive uniqueness через `lower(name)`)
- `work_log_entries` (`volume` numeric, `version` для OCC)
- `journal_state` (`scope=work_logs`, revision dirty-check)

## Concurrent editing
Используется optimistic concurrency control.
- Каждая запись имеет `version`.
- Frontend отправляет `version` при update.
- Backend обновляет запись только при совпадении `id + version`.
- При конфликте backend возвращает `VERSION_CONFLICT` (tRPC `CONFLICT`) и серверную запись.

## Dirty-check
- После `workLogs.list` frontend хранит `revision`.
- `workLogs.status({ knownRevision })`:
  - `dirty: false`, если ревизия не изменилась;
  - `dirty: true`, если `currentRevision > knownRevision`.

## AppRouter export for future frontend
```ts
import type { AppRouter } from '@worklog/api';
```

## Tests
```bash
pnpm test:api
# или
pnpm nx test api
```

Покрыты сервисы:
- `WorkLogsService`
- `DemoUsersService`
- `WorkTypesService`
