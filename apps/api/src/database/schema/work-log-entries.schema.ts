import { check, date, index, integer, numeric, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { workTypes } from './work-types.schema';
import { demoUsers } from './demo-users.schema';

export const workLogEntries = pgTable(
  'work_log_entries',
  {
    id: uuid('id').default(sql`gen_random_uuid()`).primaryKey(),
    workDate: date('work_date').notNull(),
    workTypeId: uuid('work_type_id').notNull().references(() => workTypes.id, { onUpdate: 'cascade', onDelete: 'restrict' }),
    volume: numeric('volume', { precision: 12, scale: 3 }).notNull(),
    unit: varchar('unit', { length: 32 }).notNull(),
    executorFullName: varchar('executor_full_name', { length: 20 }).notNull(),
    notes: text('notes'),
    createdByUserId: uuid('created_by_user_id').notNull().references(() => demoUsers.id, { onUpdate: 'cascade', onDelete: 'restrict' }),
    updatedByUserId: uuid('updated_by_user_id').references(() => demoUsers.id, { onUpdate: 'cascade', onDelete: 'restrict' }),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('work_log_entries_volume_positive', sql`${table.volume} > 0`),
    check('work_log_entries_version_positive', sql`${table.version} > 0`),
    check('work_log_entries_unit_non_empty', sql`length(trim(${table.unit})) > 0`),
    check('work_log_entries_executor_non_empty', sql`length(trim(${table.executorFullName})) > 0`),
    check('work_log_entries_executor_max_len', sql`length(trim(${table.executorFullName})) <= 20`),
    check('work_log_entries_notes_max_len', sql`${table.notes} is null or length(trim(${table.notes})) <= 50`),
    index('work_log_entries_work_date_created_at_idx').on(table.workDate, table.createdAt),
    index('work_log_entries_work_type_id_idx').on(table.workTypeId),
    index('work_log_entries_created_by_user_id_idx').on(table.createdByUserId),
    index('work_log_entries_updated_by_user_id_idx').on(table.updatedByUserId),
    index('work_log_entries_executor_full_name_idx').on(table.executorFullName),
  ],
);
