import { WorkLogsService } from '../work-logs.service';

describe('WorkLogsService', () => {
  const repository = {
    list: jest.fn(),
    getJournalRevision: jest.fn(),
    findById: jest.fn(),
    findConflictDetailsById: jest.fn(),
    createEntryAndIncrementRevision: jest.fn(),
    updateEntryWithVersionAndIncrementRevision: jest.fn(),
    deleteEntryAndIncrementRevision: jest.fn(),
  };

  const workTypesService = {
    requireAvailable: jest.fn(),
  };

  const service = new WorkLogsService(repository as any, workTypesService as any);

  beforeEach(() => {
    jest.clearAllMocks();
    repository.list.mockResolvedValue({ items: [], total: 0 });
    repository.getJournalRevision.mockResolvedValue('1');
    repository.findConflictDetailsById.mockResolvedValue(undefined);
    repository.createEntryAndIncrementRevision.mockResolvedValue({ id: 'created', volume: '1.000' });
    repository.updateEntryWithVersionAndIncrementRevision.mockResolvedValue({ id: '1', version: 2 });
    repository.deleteEntryAndIncrementRevision.mockResolvedValue({ id: 'deleted' });
  });

  it('lists with date filters and work date sorting', async () => {
    await service.list({ page: 2, pageSize: 10, dateFrom: '2026-06-01', dateTo: '2026-06-03', sort: 'workDate.asc' });

    expect(repository.list).toHaveBeenCalledWith({
      page: 2,
      pageSize: 10,
      dateFrom: '2026-06-01',
      dateTo: '2026-06-03',
      sort: 'workDate.asc',
    });
  });

  it('creates work log successfully', async () => {
    workTypesService.requireAvailable.mockResolvedValue({ defaultUnit: 'м²' });
    const result = await service.create({
      workDate: '2026-01-01',
      workTypeId: 'wt',
      volume: '1.1',
      executorFullName: 'User',
      currentUserId: 'u1',
    });
    expect(result.id).toBe('created');
  });

  it('create without unit uses default unit', async () => {
    workTypesService.requireAvailable.mockResolvedValue({ defaultUnit: 'м²' });
    await service.create({
      workDate: '2026-01-01',
      workTypeId: 'wt',
      volume: '1.1',
      executorFullName: 'User',
      currentUserId: 'u1',
    });
    expect(workTypesService.requireAvailable).toHaveBeenCalled();
  });

  it('create keeps createdBy from current user', async () => {
    workTypesService.requireAvailable.mockResolvedValue({ defaultUnit: 'м²' });
    await expect(
      service.create({
        workDate: '2026-01-01',
        workTypeId: 'wt',
        volume: '1.1',
        executorFullName: 'User',
        currentUserId: 'u42',
      }),
    ).resolves.toBeDefined();
    expect(repository.createEntryAndIncrementRevision).toHaveBeenCalledWith(
      expect.objectContaining({ createdByUserId: 'u42' }),
    );
  });

  it('trims notes on create and converts blanks to null', async () => {
    workTypesService.requireAvailable.mockResolvedValue({ defaultUnit: 'м²' });
    await service.create({
      workDate: '2026-01-01',
      workTypeId: 'wt',
      volume: '1.1',
      executorFullName: 'User',
      notes: '   ',
      currentUserId: 'u42',
    });
    expect(repository.createEntryAndIncrementRevision).toHaveBeenCalledWith(
      expect.objectContaining({ notes: null }),
    );
  });

  it('throws if work type not found', async () => {
    workTypesService.requireAvailable.mockRejectedValue({ code: 'WORK_TYPE_NOT_FOUND' });
    await expect(
      service.create({
        workDate: '2026-01-01',
        workTypeId: 'missing',
        volume: '1.1',
        executorFullName: 'User',
        currentUserId: 'u1',
      }),
    ).rejects.toMatchObject({ code: 'WORK_TYPE_NOT_FOUND' });
  });

  it('throws if work type inactive', async () => {
    workTypesService.requireAvailable.mockRejectedValue({ code: 'WORK_TYPE_NOT_AVAILABLE' });
    await expect(
      service.create({
        workDate: '2026-01-01',
        workTypeId: 'inactive',
        volume: '1.1',
        executorFullName: 'User',
        currentUserId: 'u1',
      }),
    ).rejects.toMatchObject({ code: 'WORK_TYPE_NOT_AVAILABLE' });
  });

  it('updates successfully with valid version', async () => {
    repository.findById.mockResolvedValue({ id: '1', version: 1 });
    workTypesService.requireAvailable.mockResolvedValue({ id: 'w1' });
    await expect(service.update({ id: '1', version: 1, currentUserId: 'u1' })).resolves.toMatchObject({ id: '1' });
  });

  it('update keeps updatedByUserId from current user', async () => {
    repository.findById.mockResolvedValue({ id: '1', version: 1 });
    await service.update({ id: '1', version: 1, currentUserId: 'u2' });
    expect(repository.updateEntryWithVersionAndIncrementRevision).toHaveBeenCalledWith(
      expect.objectContaining({ updatedByUserId: 'u2' }),
    );
  });

  it('update leaves notes untouched when omitted', async () => {
    repository.findById.mockResolvedValue({ id: '1', version: 1 });
    await service.update({ id: '1', version: 1, currentUserId: 'u2' });
    expect(repository.updateEntryWithVersionAndIncrementRevision).toHaveBeenCalledWith(
      expect.objectContaining({ notes: undefined }),
    );
  });

  it('throws VERSION_CONFLICT on version mismatch', async () => {
    const entry = {
      id: '1',
      workDate: '2026-06-03',
      workTypeId: 'work-type-1',
      volume: '5.000',
      unit: 'м3',
      executorFullName: 'Server User',
      notes: 'Server notes',
      version: 2,
      createdAt: new Date('2026-06-03T00:00:00.000Z'),
      updatedAt: new Date('2026-06-04T00:00:00.000Z'),
    };
    repository.findById.mockResolvedValue(entry);
    repository.findConflictDetailsById.mockResolvedValue({
      entry,
      changedByUser: { id: 'u2', fullName: 'Сергей Иванов', role: 'brigadier' },
    });
    repository.updateEntryWithVersionAndIncrementRevision.mockResolvedValue(null);
    await expect(service.update({ id: '1', version: 1, currentUserId: 'u1' })).rejects.toMatchObject({
      code: 'CONFLICT',
      cause: {
        code: 'VERSION_CONFLICT',
        data: {
          attemptedVersion: 1,
          changedByUser: { id: 'u2', fullName: 'Сергей Иванов', role: 'brigadier' },
          conflictVersion: 2,
          serverRecord: expect.objectContaining({
            id: '1',
            workTypeId: 'work-type-1',
            version: 2,
            updatedAt: '2026-06-04T00:00:00.000Z',
          }),
        },
      },
    });
  });

  it('throws not found when updating missing record', async () => {
    repository.findById.mockResolvedValue(undefined);
    await expect(service.update({ id: 'missing', version: 1, currentUserId: 'u1' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      cause: { code: 'WORK_LOG_NOT_FOUND' },
    });
  });

  it('deletes successfully', async () => {
    await expect(service.delete('1')).resolves.toMatchObject({ id: 'deleted' });
    expect(repository.deleteEntryAndIncrementRevision).toHaveBeenCalledWith('1');
  });

  it('dirty false when revisions equal', async () => {
    repository.getJournalRevision.mockResolvedValue('5');
    await expect(service.status('5')).resolves.toEqual({ dirty: false, currentRevision: '5' });
  });

  it('dirty true when revision increased', async () => {
    repository.getJournalRevision.mockResolvedValue('6');
    await expect(service.status('5')).resolves.toEqual({ dirty: true, currentRevision: '6' });
  });
});
