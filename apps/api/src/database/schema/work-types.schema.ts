import { boolean, check, index, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const workTypes = pgTable(
  'work_types',
  {
    id: uuid('id').default(sql`gen_random_uuid()`).primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    defaultUnit: varchar('default_unit', { length: 32 }).notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('work_types_name_non_empty', sql`length(trim(${table.name})) > 0`),
    check('work_types_default_unit_non_empty', sql`length(trim(${table.defaultUnit})) > 0`),
    uniqueIndex('work_types_lower_name_uidx').on(sql`lower(${table.name})`),
    index('work_types_is_active_idx').on(table.isActive),
  ],
);
