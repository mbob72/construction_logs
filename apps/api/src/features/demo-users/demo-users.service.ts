import { Injectable } from '@nestjs/common';
import { DemoUsersRepository } from './demo-users.repository';
import { throwAppError } from '../../common/errors/app-error';

@Injectable()
export class DemoUsersService {
  constructor(private readonly repository: DemoUsersRepository) {}

  async listActive() {
    return this.repository.listActive();
  }

  async getActiveById(id: string) {
    return this.repository.findActiveById(id);
  }

  async requireActiveById(id: string) {
    const user = await this.repository.findById(id);
    if (!user) {
      throwAppError({ code: 'DEMO_USER_NOT_FOUND', message: 'Demo user not found', trpcCode: 'UNAUTHORIZED' });
    }
    if (!user.isActive) {
      throwAppError({ code: 'DEMO_USER_INACTIVE', message: 'Demo user is inactive', trpcCode: 'FORBIDDEN' });
    }
    return user;
  }
}
