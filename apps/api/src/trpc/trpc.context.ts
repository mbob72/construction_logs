import { INestApplicationContext } from '@nestjs/common';
import { DemoUsersService } from '../features/demo-users/demo-users.service';

type TrpcRequest = {
  header?: (name: string) => string | undefined;
};

export type TrpcContext = {
  currentUser: {
    id: string;
    fullName: string;
    role: string;
  } | null;
};

export async function createTrpcContext(
  req: TrpcRequest,
  app: INestApplicationContext,
): Promise<TrpcContext> {
  const demoUsersService = app.get(DemoUsersService);
  const userId = req.header?.('x-demo-user-id');

  if (!userId) {
    return { currentUser: null };
  }

  const user = await demoUsersService.requireActiveById(userId);
  return {
    currentUser: { id: user.id, fullName: user.fullName, role: user.role },
  };
}
