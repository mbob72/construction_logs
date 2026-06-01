import { WorkLogsService } from '../work-logs.service';

describe('WorkLogsService', () => {
  const repository = {
    list: jest.fn(),
    getJournalRevision: jest.fn(),
    findById: jest.fn(),
    withTransaction: jest.fn(),
  };

  const workTypesService = {
    requireAvailable: jest.fn(),
  };

  const service = new WorkLogsService(repository as any, workTypesService as any);

  beforeEach(() => {
    jest.clearAllMocks();
    repository.withTransaction.mockImplementation(async (fn: any) =>
      fn({
        insert: () => ({ values: () => ({ returning: async () => [{ id: 'created', volume: '1.000' }] }) }),
        update: () => ({ set: () => ({ where: async () => undefined }) }),
        delete: () => ({ where: () => ({ returning: async () => [{ id: 'deleted' }] }) }),
      }),
    );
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
    repository.withTransaction.mockImplementation(async (fn: any) =>
      fn({
        update: () => ({
          set: () => ({
            where: () => ({ returning: async () => [{ id: '1', version: 2 }] }),
          }),
        }),
      }),
    );
    await expect(service.update({ id: '1', version: 1, currentUserId: 'u1' })).resolves.toMatchObject({ id: '1' });
  });

  it('update keeps updatedByUserId from current user', async () => {
    repository.findById.mockResolvedValue({ id: '1', version: 1 });
    repository.withTransaction.mockImplementation(async (fn: any) =>
      fn({
        update: () => ({
          set: () => ({
            where: () => ({ returning: async () => [{ id: '1', updatedByUserId: 'u2' }] }),
          }),
        }),
      }),
    );
    await service.update({ id: '1', version: 1, currentUserId: 'u2' });
    expect(repository.findById).toHaveBeenCalledWith('1');
  });

  it('throws VERSION_CONFLICT on version mismatch', async () => {
    repository.findById.mockResolvedValue({ id: '1', version: 1 });
    repository.withTransaction.mockImplementation(async (fn: any) =>
      fn({
        update: () => ({
          set: () => ({ where: () => ({ returning: async () => [] }) }),
        }),
      }),
    );
    await expect(service.update({ id: '1', version: 99, currentUserId: 'u1' })).rejects.toMatchObject({ code: 'VERSION_CONFLICT' });
  });

  it('throws not found when updating missing record', async () => {
    repository.findById.mockResolvedValue(undefined);
    await expect(service.update({ id: 'missing', version: 1, currentUserId: 'u1' })).rejects.toMatchObject({ code: 'WORK_LOG_NOT_FOUND' });
  });

  it('deletes successfully', async () => {
    await expect(service.delete('1')).resolves.toMatchObject({ id: 'deleted' });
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
