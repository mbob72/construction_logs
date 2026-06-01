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
- Optimistic concurrency (`version`): простое и надежное разрешение редких конфликтов редактирования.

## Project structure
- `apps/api/src/features/*` — feature-slice модули backend.
- `apps/api/src/trpc` — transport и роутинг tRPC.
- `apps/api/src/database` — schema, провайдер, seed.
- `drizzle/*` — SQL миграции.
- `apps/api/src/index.ts` — type-only экспорт `AppRouter` для будущего frontend.

## Run (local)
1. `cp .env.example .env`
2. `pnpm install`
3. `docker-compose up -d postgres`
4. `pnpm db:migrate`
5. `pnpm db:seed`
6. `pnpm serve:api`

tRPC endpoint: `http://localhost:3000/trpc`

## Run (single command)
- `docker-compose up --build`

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
- Заголовок: `x-demo-user-id: <uuid>`
- Public procedure: `demoUsers.list`
- Все business procedures требуют пользователя.
- Ошибки: `DEMO_USER_REQUIRED`, `DEMO_USER_NOT_FOUND`, `DEMO_USER_INACTIVE`.

## tRPC API
- `demoUsers.list`
- `workTypes.list`
- `workTypes.create`
- `workTypes.update`
- `workTypes.disable` (soft disable)
- `workLogs.list`
- `workLogs.getById`
- `workLogs.create`
- `workLogs.update` (optimistic concurrency)
- `workLogs.delete` (hard delete)
- `workLogs.status`

## DB schema
- `demo_users`
- `work_types` (case-insensitive uniqueness через `lower(name)`)
- `work_log_entries` (`volume` numeric, `version` for OCC)
- `journal_state` (`scope=work_logs`, revision dirty-check)

## Concurrent editing
Используется optimistic concurrency control.
- Каждая запись имеет `version`.
- Frontend отправляет `version` при update.
- Backend обновляет только при `id + version` совпадении.
- При конфликте возвращается `VERSION_CONFLICT` и серверная запись.

Почему не pessimistic lock:
- HTTP-редактирование не держит долгую DB-транзакцию;
- PostgreSQL row locks живут только внутри транзакции;
- app-level locks требуют TTL/heartbeat/force-unlock;
- для этого сценария оптимистичный подход проще и устойчивее.

## Dirty-check
- После `workLogs.list` frontend хранит `revision`.
- `workLogs.status({ knownRevision })` возвращает:
  - `dirty: false`, если ревизия не изменилась;
  - `dirty: true`, если `currentRevision > knownRevision`.

## AppRouter export for future frontend
```ts
import type { AppRouter } from '@worklog/api';
```

## Tests
Запуск:
- `pnpm test:api`
- или `pnpm nx test api`

Покрыты сервисы:
- `WorkLogsService`
- `DemoUsersService`
- `WorkTypesService`
