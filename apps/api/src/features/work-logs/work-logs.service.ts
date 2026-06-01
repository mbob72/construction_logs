import { Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import { throwAppError } from '../../common/errors/app-error';
import { demoUsers, journalState, workLogEntries, workTypes } from '../../database/schema';
import { WorkLogsRepository } from './work-logs.repository';
import { WorkTypesService } from '../work-types/work-types.service';

@Injectable()
export class WorkLogsService {
  constructor(
    private readonly repository: WorkLogsRepository,
    private readonly workTypesService: WorkTypesService,
  ) {}

  async list(input: {
    page?: number;
    pageSize?: number;
    dateFrom?: string;
    dateTo?: string;
    workTypeId?: string;
    sort?: 'workDate.asc' | 'workDate.desc' | 'createdAt.asc' | 'createdAt.desc';
  }) {
    const page = input.page ?? 1;
    const pageSize = Math.min(input.pageSize ?? 20, 100);
    const sort = input.sort ?? 'workDate.desc';
    const { items, total } = await this.repository.list({ ...input, page, pageSize, sort });
    const revision = await this.repository.getJournalRevision();

    return {
      items: items.map((i) => ({
        id: i.entry.id,
        workDate: i.entry.workDate,
        workType: i.workType,
        volume: String(i.entry.volume),
        unit: i.entry.unit,
        executorFullName: i.entry.executorFullName,
        notes: i.entry.notes,
        version: i.entry.version,
        createdAt: i.entry.createdAt.toISOString(),
        updatedAt: i.entry.updatedAt.toISOString(),
      })),
      page,
      pageSize,
      total,
      revision,
    };
  }

  async getById(id: string) {
    const found = await this.repository.findById(id);
    if (!found) {
      throwAppError({ code: 'WORK_LOG_NOT_FOUND', message: 'Work log entry was not found', trpcCode: 'NOT_FOUND' });
    }
    return found;
  }

  async create(input: {
    workDate: string;
    workTypeId: string;
    volume: string | number;
    unit?: string;
    executorFullName: string;
    notes?: string | null;
    currentUserId: string;
  }) {
    const workType = await this.workTypesService.requireAvailable(input.workTypeId);

    return this.repository.withTransaction(async (tx) => {
      const [created] = await tx
        .insert(workLogEntries)
        .values({
          workDate: input.workDate,
          workTypeId: input.workTypeId,
          volume: String(input.volume),
          unit: input.unit?.trim() || workType.defaultUnit,
          executorFullName: input.executorFullName.trim(),
          notes: input.notes ?? null,
          createdByUserId: input.currentUserId,
        })
        .returning();

      await tx
        .update(journalState)
        .set({ revision: sql`${journalState.revision} + 1`, updatedAt: sql`now()` })
        .where(eq(journalState.scope, 'work_logs'));

      return created;
    });
  }

  async update(input: {
    id: string;
    version: number;
    currentUserId: string;
    workDate?: string;
    workTypeId?: string;
    volume?: string | number;
    unit?: string;
    executorFullName?: string;
    notes?: string | null;
  }) {
    const existing = await this.repository.findById(input.id);
    if (!existing) {
      throwAppError({ code: 'WORK_LOG_NOT_FOUND', message: 'Work log entry was not found', trpcCode: 'NOT_FOUND' });
    }

    if (input.workTypeId) {
      await this.workTypesService.requireAvailable(input.workTypeId);
    }

    return this.repository.withTransaction(async (tx) => {
      const [updated] = await tx
        .update(workLogEntries)
        .set({
          workDate: input.workDate,
          workTypeId: input.workTypeId,
          volume: input.volume !== undefined ? String(input.volume) : undefined,
          unit: input.unit?.trim(),
          executorFullName: input.executorFullName?.trim(),
          notes: input.notes,
          version: sql`${workLogEntries.version} + 1`,
          updatedByUserId: input.currentUserId,
          updatedAt: sql`now()`,
        })
        .where(and(eq(workLogEntries.id, input.id), eq(workLogEntries.version, input.version)))
        .returning();

      if (!updated) {
        const serverRecord = await this.repository.findById(input.id);
        throwAppError({
          code: 'VERSION_CONFLICT',
          message: 'The record was changed by another user',
          trpcCode: 'CONFLICT',
          data: { serverRecord },
        });
      }

      await tx
        .update(journalState)
        .set({ revision: sql`${journalState.revision} + 1`, updatedAt: sql`now()` })
        .where(eq(journalState.scope, 'work_logs'));

      return updated;
    });
  }

  async delete(id: string) {
    return this.repository.withTransaction(async (tx) => {
      const [deleted] = await tx.delete(workLogEntries).where(eq(workLogEntries.id, id)).returning();
      if (!deleted) {
        throwAppError({ code: 'WORK_LOG_NOT_FOUND', message: 'Work log entry was not found', trpcCode: 'NOT_FOUND' });
      }
      await tx
        .update(journalState)
        .set({ revision: sql`${journalState.revision} + 1`, updatedAt: sql`now()` })
        .where(eq(journalState.scope, 'work_logs'));
      return { id: deleted.id };
    });
  }

  async status(knownRevision: string | number) {
    const currentRevision = await this.repository.getJournalRevision();
    return { dirty: BigInt(currentRevision) > BigInt(knownRevision), currentRevision };
  }
}
