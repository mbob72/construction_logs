import { bigint, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';

export const journalState = pgTable('journal_state', {
  scope: varchar('scope', { length: 64 }).primaryKey(),
  revision: bigint('revision', { mode: 'number' }).notNull().default(1),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
