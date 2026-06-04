import { Injectable } from '@nestjs/common';
import { and, asc, desc, eq, gte, lte, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { DbClient, InjectDb } from '../../database/database.provider';
import { demoUsers, journalState, workLogEntries, workTypes } from '../../database/schema';

type DbTransaction = Parameters<Parameters<DbClient['transaction']>[0]>[0];

@Injectable()
export class WorkLogsRepository {
  constructor(@InjectDb() private readonly db: DbClient) {}

  async getJournalRevision() {
    const row = await this.db.query.journalState.findFirst({ where: eq(journalState.scope, 'work_logs') });
    return String(row?.revision ?? 1);
  }

  async findById(id: string) {
    return this.db.query.workLogEntries.findFirst({ where: eq(workLogEntries.id, id) });
  }

  async findConflictDetailsById(id: string) {
    const createdByUsers = alias(demoUsers, 'created_by_users');
    const updatedByUsers = alias(demoUsers, 'updated_by_users');

    const [found] = await this.db
      .select({
        entry: workLogEntries,
        changedByUser: {
          id: sql<string>`coalesce(${updatedByUsers.id}, ${createdByUsers.id})`,
          fullName: sql<string>`coalesce(${updatedByUsers.fullName}, ${createdByUsers.fullName})`,
          role: sql<string>`coalesce(${updatedByUsers.role}, ${createdByUsers.role})`,
        },
      })
      .from(workLogEntries)
      .innerJoin(createdByUsers, eq(workLogEntries.createdByUserId, createdByUsers.id))
      .leftJoin(updatedByUsers, eq(workLogEntries.updatedByUserId, updatedByUsers.id))
      .where(eq(workLogEntries.id, id))
      .limit(1);

    return found;
  }

  async createEntryAndIncrementRevision(input: {
    workDate: string;
    workTypeId: string;
    volume: string;
    unit: string;
    executorFullName: string;
    notes: string | null;
    createdByUserId: string;
  }) {
    return this.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(workLogEntries)
        .values({
          workDate: input.workDate,
          workTypeId: input.workTypeId,
          volume: input.volume,
          unit: input.unit,
          executorFullName: input.executorFullName,
          notes: input.notes,
          createdByUserId: input.createdByUserId,
        })
        .returning();

      await tx
        .update(journalState)
        .set({ revision: sql`${journalState.revision} + 1`, updatedAt: sql`now()` })
        .where(eq(journalState.scope, 'work_logs'));

      return created;
    });
  }

  async updateEntryWithVersionAndIncrementRevision(input: {
    id: string;
    version: number;
    updatedByUserId: string;
    workDate?: string;
    workTypeId?: string;
    volume?: string;
    unit?: string;
    executorFullName?: string;
    notes?: string | null;
  }) {
    return this.db.transaction(async (tx) => {
      const [updated] = await tx
        .update(workLogEntries)
        .set({
          workDate: input.workDate,
          workTypeId: input.workTypeId,
          volume: input.volume,
          unit: input.unit,
          executorFullName: input.executorFullName,
          notes: input.notes,
          version: sql`${workLogEntries.version} + 1`,
          updatedByUserId: input.updatedByUserId,
          updatedAt: sql`now()`,
        })
        .where(and(eq(workLogEntries.id, input.id), eq(workLogEntries.version, input.version)))
        .returning();

      if (!updated) {
        return null;
      }

      await tx
        .update(journalState)
        .set({ revision: sql`${journalState.revision} + 1`, updatedAt: sql`now()` })
        .where(eq(journalState.scope, 'work_logs'));

      return updated;
    });
  }

  async deleteEntryAndIncrementRevision(id: string) {
    return this.db.transaction(async (tx) => {
      const [deleted] = await tx.delete(workLogEntries).where(eq(workLogEntries.id, id)).returning();
      if (!deleted) {
        return null;
      }

      await tx
        .update(journalState)
        .set({ revision: sql`${journalState.revision} + 1`, updatedAt: sql`now()` })
        .where(eq(journalState.scope, 'work_logs'));

      return { id: deleted.id };
    });
  }

  async list(input: {
    page: number;
    pageSize: number;
    dateFrom?: string;
    dateTo?: string;
    sort: 'workDate.asc' | 'workDate.desc';
  }) {
    const where = and(
      input.dateFrom ? gte(workLogEntries.workDate, input.dateFrom) : undefined,
      input.dateTo ? lte(workLogEntries.workDate, input.dateTo) : undefined,
    );

    const orderBy =
      input.sort === 'workDate.asc'
        ? [asc(workLogEntries.workDate), asc(workLogEntries.createdAt)]
        : [desc(workLogEntries.workDate), desc(workLogEntries.createdAt)];

    const [items, totalRows] = await Promise.all([
      this.db
        .select({
          entry: workLogEntries,
          workType: { id: workTypes.id, name: workTypes.name },
        })
        .from(workLogEntries)
        .innerJoin(workTypes, eq(workLogEntries.workTypeId, workTypes.id))
        .where(where)
        .orderBy(...orderBy)
        .limit(input.pageSize)
        .offset((input.page - 1) * input.pageSize),
      this.db.select({ count: sql<number>`count(*)::int` }).from(workLogEntries).where(where),
    ]);

    return { items, total: totalRows[0]?.count ?? 0 };
  }

  async withTransaction<T>(fn: (tx: DbTransaction) => Promise<T>) {
    return this.db.transaction((tx) => fn(tx));
  }
}
