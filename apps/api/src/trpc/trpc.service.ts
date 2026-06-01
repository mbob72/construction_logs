import { Injectable } from '@nestjs/common';
import { createAppRouter } from './app.router';
import { DemoUsersService } from '../features/demo-users/demo-users.service';
import { WorkTypesService } from '../features/work-types/work-types.service';
import { WorkLogsService } from '../features/work-logs/work-logs.service';

@Injectable()
export class TrpcService {
  appRouter;

  constructor(
    demoUsersService: DemoUsersService,
    workTypesService: WorkTypesService,
    workLogsService: WorkLogsService,
  ) {
    this.appRouter = createAppRouter({ demoUsersService, workTypesService, workLogsService });
  }
}
