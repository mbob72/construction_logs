import { DemoUsersService } from './demo-users.service';
import { router, publicProcedure } from '../../trpc/trpc.procedures';

export const createDemoUsersRouter = (service: DemoUsersService) =>
  router({
    list: publicProcedure.query(async () => {
      const users = await service.listActive();
      return users.map((u) => ({ id: u.id, fullName: u.fullName, role: u.role }));
    }),
  });
