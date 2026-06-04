import { z } from 'zod';
import { protectedProcedure, router } from '../../trpc/trpc.procedures';
import { WorkLogsService } from './work-logs.service';

const dateYmd = /^\d{4}-\d{2}-\d{2}$/;
const MAX_EXECUTOR_NAME_LENGTH = 20;
const MAX_NOTES_LENGTH = 50;

function getTodayDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

const positiveFiniteNumberLike = z.union([z.string(), z.number()]).refine((value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) && numberValue > 0;
}, 'Volume must be a positive finite number');

const workDateNotFuture = z
  .string()
  .regex(dateYmd)
  .refine((value) => value <= getTodayDateString(), 'Work date cannot be in the future');

export const createWorkLogsRouter = (service: WorkLogsService) =>
  router({
    list: protectedProcedure
      .input(
        z
          .object({
            page: z.number().int().positive().optional(),
            pageSize: z.number().int().positive().max(100).optional(),
            dateFrom: z.string().regex(dateYmd).optional(),
            dateTo: z.string().regex(dateYmd).optional(),
            sort: z.enum(['workDate.asc', 'workDate.desc']).optional(),
          })
          .optional(),
      )
      .query(({ input }) => service.list(input ?? {})),
    getById: protectedProcedure.input(z.object({ id: z.string().uuid() })).query(({ input }) => service.getById(input.id)),
    create: protectedProcedure
      .input(
        z.object({
          workDate: workDateNotFuture,
          workTypeId: z.string().uuid(),
          volume: positiveFiniteNumberLike,
          unit: z.string().trim().min(1).max(32).optional(),
          executorFullName: z.string().trim().min(1).max(MAX_EXECUTOR_NAME_LENGTH),
          notes: z.string().trim().max(MAX_NOTES_LENGTH).nullable().optional(),
        }),
      )
      .mutation(({ ctx, input }) => service.create({ ...input, currentUserId: ctx.currentUser!.id })),
    update: protectedProcedure
      .input(
        z.object({
          id: z.string().uuid(),
          version: z.number().int().positive(),
          workDate: workDateNotFuture.optional(),
          workTypeId: z.string().uuid().optional(),
          volume: positiveFiniteNumberLike.optional(),
          unit: z.string().trim().min(1).max(32).optional(),
          executorFullName: z.string().trim().min(1).max(MAX_EXECUTOR_NAME_LENGTH).optional(),
          notes: z.string().trim().max(MAX_NOTES_LENGTH).nullable().optional(),
        }),
      )
      .mutation(({ ctx, input }) => service.update({ ...input, currentUserId: ctx.currentUser!.id })),
    delete: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(({ input }) => service.delete(input.id)),
    status: protectedProcedure
      .input(
        z.object({
          knownRevision: z.union([z.number().int().nonnegative(), z.string().regex(/^\d+$/)]),
        }),
      )
      .query(({ input }) => service.status(input.knownRevision)),
  });
