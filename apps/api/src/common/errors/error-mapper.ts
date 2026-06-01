import { TRPCError } from '@trpc/server';
import { AppError } from './app-error';

export function toTrpcError(error: unknown): TRPCError {
  if (error instanceof TRPCError) {
    return error;
  }

  if (error instanceof AppError) {
    return new TRPCError({
      code: error.trpcCode,
      message: error.message,
      cause: error,
    });
  }

  return new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Unexpected server error' });
}
