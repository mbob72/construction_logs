import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { TrpcModule } from './trpc/trpc.module';
import { DemoUsersModule } from './features/demo-users/demo-users.module';
import { WorkTypesModule } from './features/work-types/work-types.module';
import { WorkLogsModule } from './features/work-logs/work-logs.module';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    DemoUsersModule,
    WorkTypesModule,
    WorkLogsModule,
    TrpcModule,
  ],
})
export class AppModule {}
