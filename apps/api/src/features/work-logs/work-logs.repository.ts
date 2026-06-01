import { Injectable } from '@nestjs/common';
import { and, asc, desc, eq, gte, lte, sql } from 'drizzle-orm';
import { DbClient, InjectDb } from '../../database/database.provider';
import { journalState, workLogEntries, workTypes } from '../../database/schema';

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

  async list(input: {
    page: number;
    pageSize: number;
    dateFrom?: string;
    dateTo?: string;
    workTypeId?: string;
    sort: 'workDate.asc' | 'workDate.desc' | 'createdAt.asc' | 'createdAt.desc';
  }) {
    const where = and(
      input.dateFrom ? gte(workLogEntries.workDate, input.dateFrom) : undefined,
      input.dateTo ? lte(workLogEntries.workDate, input.dateTo) : undefined,
      input.workTypeId ? eq(workLogEntries.workTypeId, input.workTypeId) : undefined,
    );

    const orderBy =
      input.sort === 'workDate.asc'
        ? [asc(workLogEntries.workDate), asc(workLogEntries.createdAt)]
        : input.sort === 'createdAt.asc'
          ? [asc(workLogEntries.createdAt)]
          : input.sort === 'createdAt.desc'
            ? [desc(workLogEntries.createdAt)]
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
