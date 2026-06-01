import { Module } from '@nestjs/common';
import { DemoUsersRepository } from './demo-users.repository';
import { DemoUsersService } from './demo-users.service';

@Module({
  providers: [DemoUsersRepository, DemoUsersService],
  exports: [DemoUsersService],
})
export class DemoUsersModule {}
