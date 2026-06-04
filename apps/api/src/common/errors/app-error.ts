import { TRPCError } from '@trpc/server';
import { AppErrorCode } from './app-error-codes';

export class AppError extends Error {
  constructor(
    public readonly code: AppErrorCode,
    message: string,
    public readonly trpcCode: TRPCError['code'] = 'BAD_REQUEST',
    public readonly data?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export function throwAppError(args: {
  code: AppErrorCode;
  message: string;
  trpcCode?: TRPCError['code'];
  data?: Record<string, unknown>;
}): never {
  const error = new TRPCError({
    code: args.trpcCode ?? 'BAD_REQUEST',
    message: args.message,
    cause: new AppError(args.code, args.message, args.trpcCode, args.data),
  }) as TRPCError & { appCode: AppErrorCode; appData: Record<string, unknown> | null };

  error.appCode = args.code;
  error.appData = args.data ?? null;

  throw error;
}
