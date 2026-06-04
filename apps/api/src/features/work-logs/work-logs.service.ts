import { Injectable } from '@nestjs/common';
import { throwAppError } from '../../common/errors/app-error';
import { WorkLogsRepository } from './work-logs.repository';
import { WorkTypesService } from '../work-types/work-types.service';

type WorkLogEntryRecord = NonNullable<Awaited<ReturnType<WorkLogsRepository['findById']>>>;
type WorkLogConflictDetails = NonNullable<Awaited<ReturnType<WorkLogsRepository['findConflictDetailsById']>>>;

function mapWorkLogEntryRecord(record: WorkLogEntryRecord) {
  return {
    id: record.id,
    workDate: record.workDate,
    workTypeId: record.workTypeId,
    volume: String(record.volume),
    unit: record.unit,
    executorFullName: record.executorFullName,
    notes: record.notes,
    version: record.version,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function mapWorkLogConflictDetails(details: WorkLogConflictDetails) {
  return {
    serverRecord: mapWorkLogEntryRecord(details.entry),
    changedByUser: details.changedByUser,
  };
}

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
    sort?: 'workDate.asc' | 'workDate.desc';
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
    return this.repository.createEntryAndIncrementRevision({
      workDate: input.workDate,
      workTypeId: input.workTypeId,
      volume: String(input.volume),
      unit: input.unit?.trim() || workType.defaultUnit,
      executorFullName: input.executorFullName.trim(),
      notes: input.notes?.trim() || null,
      createdByUserId: input.currentUserId,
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

    const updated = await this.repository.updateEntryWithVersionAndIncrementRevision({
      id: input.id,
      version: input.version,
      updatedByUserId: input.currentUserId,
      workDate: input.workDate,
      workTypeId: input.workTypeId,
      volume: input.volume !== undefined ? String(input.volume) : undefined,
      unit: input.unit?.trim(),
      executorFullName: input.executorFullName?.trim(),
      notes: input.notes !== undefined ? input.notes?.trim() || null : undefined,
    });

    if (!updated) {
      const conflictDetails = await this.repository.findConflictDetailsById(input.id);
      const conflict = conflictDetails ? mapWorkLogConflictDetails(conflictDetails) : null;
      throwAppError({
        code: 'VERSION_CONFLICT',
        message: 'The record was changed by another user',
        trpcCode: 'CONFLICT',
        data: {
          attemptedVersion: input.version,
          changedByUser: conflict?.changedByUser ?? null,
          conflictVersion: conflict?.serverRecord.version ?? null,
          serverRecord: conflict?.serverRecord ?? null,
        },
      });
    }

    return updated;
  }

  async delete(id: string) {
    const deleted = await this.repository.deleteEntryAndIncrementRevision(id);
    if (!deleted) {
      throwAppError({ code: 'WORK_LOG_NOT_FOUND', message: 'Work log entry was not found', trpcCode: 'NOT_FOUND' });
    }
    return deleted;
  }

  async status(knownRevision: string | number) {
    const currentRevision = await this.repository.getJournalRevision();
    return { dirty: BigInt(currentRevision) > BigInt(knownRevision), currentRevision };
  }
}
