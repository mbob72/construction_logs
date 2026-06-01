import { boolean, check, index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const demoUsers = pgTable(
  'demo_users',
  {
    id: uuid('id').default(sql`gen_random_uuid()`).primaryKey(),
    fullName: varchar('full_name', { length: 255 }).notNull(),
    role: varchar('role', { length: 64 }).notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('demo_users_full_name_non_empty', sql`length(trim(${table.fullName})) > 0`),
    check('demo_users_role_non_empty', sql`length(trim(${table.role})) > 0`),
    index('demo_users_is_active_idx').on(table.isActive),
    index('demo_users_lower_full_name_idx').on(sql`lower(${table.fullName})`),
  ],
);
