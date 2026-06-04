import { createWorkLogsRouter } from '../work-logs.router';

describe('WorkLogsRouter validation', () => {
  const service = {
    list: jest.fn(),
    getById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    status: jest.fn(),
  };

  const caller = createWorkLogsRouter(service as any).createCaller({
    currentUser: {
      id: '89e32753-0cfb-459e-a257-bd3fe9507a99',
      fullName: 'Test User',
      role: 'foreman',
    },
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-06-04T12:00:00.000Z'));
    service.create.mockResolvedValue({ id: 'created' });
    service.update.mockResolvedValue({ id: 'updated' });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each(['Infinity', Infinity, '1e309'])('rejects non-finite create volume: %p', async (volume) => {
    await expect(
      caller.create({
        workDate: '2026-06-04',
        workTypeId: '4eea9a85-850c-4dd7-8485-c6d34321b8d2',
        volume,
        executorFullName: 'Test User',
      }),
    ).rejects.toThrow('Volume must be a positive finite number');

    expect(service.create).not.toHaveBeenCalled();
  });

  it('rejects future create work date', async () => {
    await expect(
      caller.create({
        workDate: '2026-06-05',
        workTypeId: '4eea9a85-850c-4dd7-8485-c6d34321b8d2',
        volume: '1',
        executorFullName: 'Test User',
      }),
    ).rejects.toThrow('Work date cannot be in the future');

    expect(service.create).not.toHaveBeenCalled();
  });

  it('rejects future update work date', async () => {
    await expect(
      caller.update({
        id: 'ad8e2ef4-5185-4eb3-a0e0-c289f9033166',
        version: 1,
        workDate: '2026-06-05',
      }),
    ).rejects.toThrow('Work date cannot be in the future');

    expect(service.update).not.toHaveBeenCalled();
  });
});
