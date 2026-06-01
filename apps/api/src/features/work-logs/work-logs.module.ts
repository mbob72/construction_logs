import { Module } from '@nestjs/common';
import { WorkTypesModule } from '../work-types/work-types.module';
import { WorkLogsRepository } from './work-logs.repository';
import { WorkLogsService } from './work-logs.service';

@Module({
  imports: [WorkTypesModule],
  providers: [WorkLogsRepository, WorkLogsService],
  exports: [WorkLogsService],
})
export class WorkLogsModule {}
