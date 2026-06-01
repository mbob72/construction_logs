import type { Config } from 'drizzle-kit';

export default {
  schema: './apps/api/src/database/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/worklog',
  },
} satisfies Config;
