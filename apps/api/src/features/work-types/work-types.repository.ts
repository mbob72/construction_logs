import { Injectable } from '@nestjs/common';
import { and, eq, ilike, sql } from 'drizzle-orm';
import { DbClient, InjectDb } from '../../database/database.provider';
import { workTypes } from '../../database/schema';

@Injectable()
export class WorkTypesRepository {
  constructor(@InjectDb() private readonly db: DbClient) {}

  async list(includeInactive = false) {
    const where = includeInactive ? undefined : eq(workTypes.isActive, true);
    return this.db.select().from(workTypes).where(where);
  }

  async findById(id: string) {
    return this.db.query.workTypes.findFirst({ where: eq(workTypes.id, id) });
  }

  async findByNameInsensitive(name: string) {
    return this.db.query.workTypes.findFirst({ where: ilike(workTypes.name, name) });
  }

  async create(input: { name: string; defaultUnit: string }) {
    const [row] = await this.db
      .insert(workTypes)
      .values({ name: input.name, defaultUnit: input.defaultUnit })
      .returning();
    return row;
  }

  async update(id: string, input: Partial<{ name: string; defaultUnit: string; isActive: boolean }>) {
    const [row] = await this.db
      .update(workTypes)
      .set({ ...input, updatedAt: sql`now()` })
      .where(eq(workTypes.id, id))
      .returning();
    return row;
  }
}
