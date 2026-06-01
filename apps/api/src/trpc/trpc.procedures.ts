import { initTRPC } from '@trpc/server';
import { TrpcContext } from './trpc.context';
import { AppError, throwAppError } from '../common/errors/app-error';

const t = initTRPC.context<TrpcContext>().create({
  errorFormatter({ shape, error }) {
    const cause = error.cause;
    if (cause instanceof AppError) {
      return {
        ...shape,
        message: cause.message,
        data: {
          ...shape.data,
          appCode: cause.code,
          appData: cause.data ?? null,
        },
      };
    }

    return shape;
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.currentUser) {
    throwAppError({
      code: 'DEMO_USER_REQUIRED',
      message: 'Demo user id is required',
      trpcCode: 'UNAUTHORIZED',
    });
  }
  return next({ ctx });
});
