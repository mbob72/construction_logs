import { Inject } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export type DbClient = ReturnType<typeof drizzle<typeof schema>>;

export const DB_CLIENT = 'DB_CLIENT';

export const databaseProvider = {
  provide: DB_CLIENT,
  inject: ['ENV_CONFIG'],
  useFactory: (env: { DATABASE_URL: string }) => {
    const pool = new Pool({ connectionString: env.DATABASE_URL });
    return drizzle(pool, { schema });
  },
};

export const InjectDb = () => Inject(DB_CLIENT);
