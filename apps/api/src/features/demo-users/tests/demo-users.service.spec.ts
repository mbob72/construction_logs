import { DemoUsersService } from '../demo-users.service';

describe('DemoUsersService', () => {
  const repository = {
    listActive: jest.fn(),
    findById: jest.fn(),
    findActiveById: jest.fn(),
  };
  const service = new DemoUsersService(repository as any);

  beforeEach(() => jest.clearAllMocks());

  it('returns active users', async () => {
    repository.listActive.mockResolvedValue([{ id: '1' }]);
    await expect(service.listActive()).resolves.toEqual([{ id: '1' }]);
  });

  it('finds active user by id', async () => {
    repository.findActiveById.mockResolvedValue({ id: 'u1' });
    await expect(service.getActiveById('u1')).resolves.toEqual({ id: 'u1' });
  });

  it('throws when user not found', async () => {
    repository.findById.mockResolvedValue(undefined);
    await expect(service.requireActiveById('u1')).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      cause: { code: 'DEMO_USER_NOT_FOUND' },
    });
  });

  it('throws when user inactive', async () => {
    repository.findById.mockResolvedValue({ id: 'u1', isActive: false });
    await expect(service.requireActiveById('u1')).rejects.toMatchObject({
      code: 'FORBIDDEN',
      cause: { code: 'DEMO_USER_INACTIVE' },
    });
  });
});
