import { Module } from '@nestjs/common';
import { TrpcService } from './trpc.service';
import { DemoUsersModule } from '../features/demo-users/demo-users.module';
import { WorkTypesModule } from '../features/work-types/work-types.module';
import { WorkLogsModule } from '../features/work-logs/work-logs.module';

@Module({
  imports: [DemoUsersModule, WorkTypesModule, WorkLogsModule],
  providers: [TrpcService],
  exports: [TrpcService],
})
export class TrpcModule {}