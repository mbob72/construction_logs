import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { sql } from 'drizzle-orm';
import { journalState } from './schema';

const users = [
  ['Иван Петров', 'foreman'],
  ['Сергей Иванов', 'brigadier'],
  ['Алексей Смирнов', 'brigadier'],
  ['Дмитрий Кузнецов', 'engineer'],
  ['Олег Соколов', 'master'],
  ['Анна Морозова', 'project_manager'],
] as const;

const types = [
  ['Кладка перегородок', 'м²'],
  ['Монтаж опалубки', 'м²'],
  ['Бетонирование', 'м³'],
  ['Армирование', 'кг'],
  ['Штукатурные работы', 'м²'],
  ['Покраска стен', 'м²'],
  ['Монтаж электрики', 'точка'],
  ['Монтаж сантехники', 'точка'],
  ['Укладка плитки', 'м²'],
  ['Демонтаж', 'м²'],
] as const;

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);

  for (const [fullName, role] of users) {
    await db.execute(sql`
      INSERT INTO demo_users (full_name, role)
      SELECT ${fullName}, ${role}
      WHERE NOT EXISTS (
        SELECT 1 FROM demo_users WHERE lower(full_name) = lower(${fullName})
      )
    `);
  }

  for (const [name, defaultUnit] of types) {
    await db.execute(sql`
      INSERT INTO work_types (name, default_unit)
      SELECT ${name}, ${defaultUnit}
      WHERE NOT EXISTS (
        SELECT 1 FROM work_types WHERE lower(name) = lower(${name})
      )
    `);
  }

  await db
    .insert(journalState)
    .values({ scope: 'work_logs', revision: 1 })
    .onConflictDoNothing({ target: journalState.scope });

  await pool.end();
}

main();
