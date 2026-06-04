import { initTRPC } from '@trpc/server';
import { TrpcContext } from './trpc.context';
import { AppError, throwAppError } from '../common/errors/app-error';

type AppErrorLike = Pick<AppError, 'code' | 'data' | 'message'>;
type FormattableAppError = {
  appCode?: string;
  appData?: Record<string, unknown> | null;
  message: string;
};

function isAppErrorLike(cause: unknown): cause is AppErrorLike {
  return (
    cause instanceof AppError ||
    (
      typeof cause === 'object' &&
      cause !== null &&
      'code' in cause &&
      'message' in cause
    )
  );
}

export function getAppErrorFormatData(cause: unknown) {
  if (!isAppErrorLike(cause)) return null;

  return {
    appCode: cause.code,
    appData: cause.data ?? null,
    message: cause.message,
  };
}

export function getDirectAppErrorFormatData(error: FormattableAppError) {
  if (!error.appCode) return null;

  return {
    appCode: error.appCode,
    appData: error.appData ?? null,
    message: error.message,
  };
}

const t = initTRPC.context<TrpcContext>().create({
  errorFormatter({ shape, error }) {
    const appErrorData = getDirectAppErrorFormatData(error) ?? getAppErrorFormatData(error.cause);
    if (appErrorData) {
      return {
        ...shape,
        message: appErrorData.message,
        data: {
          ...shape.data,
          appCode: appErrorData.appCode,
          appData: appErrorData.appData,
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
