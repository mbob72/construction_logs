# Construction Journal

Тестовый fullstack-проект «Журнал работ на строительном объекте» на `Nx` monorepo.

## Что в проекте
- `apps/api` — backend на `NestJS` + `tRPC`
- `apps/frontend` — frontend на `React` + `Vite`
- `PostgreSQL` — хранилище данных
- `drizzle` — SQL-миграции

## Требования
- `Docker` / `Docker Compose`
- `Node.js 22+`
- `pnpm 10+` или `corepack enable`

## Как запустить

### 1. Поднять базу и API
Локальный PostgreSQL отдельно не нужен.

```bash
docker compose up --build
```

Что поднимется:
- `postgres` на `localhost:5432`
- `api` на `http://localhost:3000`

При старте контейнера API автоматически:
- применяются миграции;
- выполняется seed;
- запускается backend.

### 2. Запустить frontend
В отдельном терминале:

```bash
pnpm install
pnpm start:frontend
```

Frontend будет доступен на:

```text
http://127.0.0.1:4200
```

Vite проксирует `/trpc` на backend `http://127.0.0.1:3000`.

Итого: `docker compose up --build` поднимает PostgreSQL и API. Frontend запускается второй командой: `pnpm start:frontend`.

### Локальный запуск без Docker для API
Если нужен запуск backend вне контейнера:

```bash
docker compose up -d postgres
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm serve:api
pnpm start:frontend
```

Обычный `DATABASE_URL` для такого сценария:

```env
DATABASE_URL=postgres://postgres:postgres@localhost:5432/worklog
```

## Сценарии

### Добавление записи
- Новая запись после создания помещается наверх текущей страницы таблицы.
- Это сделано специально, чтобы пользователь не потерял запись из-за серверной сортировки и пагинации.
- Такие записи живут локально поверх серверного списка до обновления с сервера.
- После нажатия `Обновить список` локально добавленные сверху записи исчезают, и таблица снова показывает чистое серверное состояние.

### Редактирование записи и справочник видов работ
- При редактировании и создании запись всегда ссылается на вид работ из справочника.
- В форме редактирования можно пополнить справочник видов работ, не выходя из записи.
- После добавления новый вид работ сразу можно использовать в текущей форме.
- Свободный ввод типа работ как значения записи не используется: в запись попадает только элемент справочника.

### Исполнитель
- Исполнителя можно выбрать из списка пользователей системы.
- Также можно ввести произвольное имя вручную.
- Для исполнителя действует сквозное ограничение длины: `20` символов на frontend, в API и в БД.

### Выбор пользователя
- Выбор пользователя в верхнем селекторе — это упрощённый аналог логина.
- Выбранный `userId` подставляется в заголовки запросов как игрушечная сессия.
- Backend использует этот идентификатор как текущего пользователя.
- Авторство создания и последнего изменения записи сохраняется и учитывается в журнале.

### Конфликты редактирования
- Редактирование защищено optimistic concurrency через поле `version`.
- Чтобы воспроизвести конфликт, нужно открыть тот же журнал во втором клиенте или вкладке.
- В первом клиенте нужно начать редактировать запись.
- Во втором клиенте нужно изменить и сохранить ту же запись.
- После этого в первом клиенте нужно попытаться сохранить старую версию.
- В этом случае первый клиент получит конфликт версий.
- Пользователь может отказаться от своего варианта и принять серверную версию.
- Пользователь может сохранить свою версию поверх актуальной версии на сервере.
- В модальном окне показывается дифф: чем отличается текущий вариант пользователя от текущей серверной версии.

## Технологии
- `Nx` + `pnpm`
- `React` + `Vite`
- `Mantine`
- `Redux Toolkit`
- `AG Grid`
- `NestJS`
- `tRPC`
- `Zod`
- `PostgreSQL`
- `Drizzle ORM`
- `Jest` и `Vitest`

## Почему такой стек
- `Nx` — удобно держать frontend и backend в одном monorepo.
- `React + Vite` — быстрый UI-слой без лишней инфраструктуры.
- `Mantine` — готовые UI-компоненты для административного интерфейса.
- `Redux Toolkit` — простое хранение состояния таблицы, пользователя и API-кэша.
- `AG Grid` — удобная табличная сетка с фильтрацией, сортировкой и кастомными ячейками.
- `NestJS` — модульная backend-архитектура.
- `tRPC` — type-safe контракт между frontend и backend.
- `Zod` — runtime-валидация входных данных.
- `Drizzle` — прозрачная работа со схемой и SQL-миграциями.
- `Optimistic concurrency` через `version` — простой и надёжный способ обработки конфликтов редактирования.

## Структура проекта
- `apps/api/src/features/*` — feature-slice backend
- `apps/api/src/trpc` — tRPC transport и роутинг
- `apps/api/src/database` — schema, seed, database provider
- `apps/frontend/src/app` — корневое приложение
- `apps/frontend/src/entities` — сущности и таблица журнала
- `apps/frontend/src/features` — пользовательские сценарии редактирования, удаления, обновления
- `drizzle/*` — SQL-миграции

## Команды

### Frontend
- `pnpm start:frontend`
- `pnpm build:frontend`
- `pnpm test:frontend`
- `pnpm typecheck:frontend`

### API
- `pnpm serve:api`
- `pnpm start:api`
- `pnpm build:api`
- `pnpm test:api`
- `pnpm lint:api`

### База
- `pnpm db:generate`
- `pnpm db:migrate`
- `pnpm db:seed`
- `pnpm db:studio`

## Demo session
- Для protected-процедур используется заголовок `x-demo-user-id: <uuid>`.
- Список пользователей отдается через `demoUsers.list`.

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

## Схема БД
- `demo_users`
- `work_types`
- `work_log_entries`
- `journal_state`

Особенности:
- `work_types` имеет case-insensitive уникальность по `lower(name)`;
- `work_log_entries.version` используется для разрешения конфликтов;
- `executor_full_name` ограничен `20` символами;
- `notes` ограничены `50` символами.

## Dirty-check списка
- После `workLogs.list` frontend хранит `revision`.
- `workLogs.status({ knownRevision })` возвращает `dirty: false`, если серверная ревизия не изменилась.
- `workLogs.status({ knownRevision })` возвращает `dirty: true`, если на сервере есть более новая версия списка.

## Тесты
```bash
pnpm test:frontend
pnpm test:api
```

Покрыты основные сценарии:
- сервисы backend;
- валидация и поведение формы записи;
- поведение селекта видов работ;
- базовые UI-компоненты frontend.
