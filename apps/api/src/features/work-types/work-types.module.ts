import { Module } from '@nestjs/common';
import { WorkTypesRepository } from './work-types.repository';
import { WorkTypesService } from './work-types.service';

@Module({
  providers: [WorkTypesRepository, WorkTypesService],
  exports: [WorkTypesService],
})
export class WorkTypesModule {}
