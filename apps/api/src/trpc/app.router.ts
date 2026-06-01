import { initTRPC } from '@trpc/server';
import { createDemoUsersRouter } from '../features/demo-users/demo-users.router';
import { createWorkTypesRouter } from '../features/work-types/work-types.router';
import { createWorkLogsRouter } from '../features/work-logs/work-logs.router';
import { DemoUsersService } from '../features/demo-users/demo-users.service';
import { WorkTypesService } from '../features/work-types/work-types.service';
import { WorkLogsService } from '../features/work-logs/work-logs.service';
import { TrpcContext } from './trpc.context';

const t = initTRPC.context<TrpcContext>().create();

export const createAppRouter = (deps: {
  demoUsersService: DemoUsersService;
  workTypesService: WorkTypesService;
  workLogsService: WorkLogsService;
}) =>
  t.router({
    demoUsers: createDemoUsersRouter(deps.demoUsersService),
    workTypes: createWorkTypesRouter(deps.workTypesService),
    workLogs: createWorkLogsRouter(deps.workLogsService),
  });

export const appRouter = t.router({});
export type AppRouter = ReturnType<typeof createAppRouter>;
