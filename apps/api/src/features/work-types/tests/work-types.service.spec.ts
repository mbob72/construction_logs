import { WorkTypesService } from '../work-types.service';

describe('WorkTypesService', () => {
  const repository = {
    list: jest.fn(),
    findById: jest.fn(),
    findByNameInsensitive: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  const service = new WorkTypesService(repository as any);

  beforeEach(() => jest.clearAllMocks());

  it('returns active work types', async () => {
    repository.list.mockResolvedValue([{ id: '1' }]);
    await expect(service.list(false)).resolves.toEqual([{ id: '1' }]);
  });

  it('creates work type', async () => {
    repository.findByNameInsensitive.mockResolvedValue(undefined);
    repository.create.mockResolvedValue({ id: '1', name: 'A', defaultUnit: 'm2' });
    await expect(service.create({ name: 'A', defaultUnit: 'm2' })).resolves.toMatchObject({ id: '1' });
  });

  it('throws on duplicate name', async () => {
    repository.findByNameInsensitive.mockResolvedValue({ id: 'dup' });
    await expect(service.create({ name: 'A', defaultUnit: 'm2' })).rejects.toMatchObject({
      code: 'CONFLICT',
      cause: { code: 'DUPLICATE_WORK_TYPE' },
    });
  });

  it('soft-disables work type', async () => {
    repository.update.mockResolvedValue({ id: '1', isActive: false });
    await expect(service.disable('1')).resolves.toMatchObject({ isActive: false });
  });
});
