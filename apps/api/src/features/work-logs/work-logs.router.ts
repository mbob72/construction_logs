import { z } from 'zod';
import { protectedProcedure, router } from '../../trpc/trpc.procedures';
import { WorkLogsService } from './work-logs.service';

const dateYmd = /^\d{4}-\d{2}-\d{2}$/;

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
            workTypeId: z.string().uuid().optional(),
            sort: z.enum(['workDate.asc', 'workDate.desc', 'createdAt.asc', 'createdAt.desc']).optional(),
          })
          .optional(),
      )
      .query(({ input }) => service.list(input ?? {})),
    getById: protectedProcedure.input(z.object({ id: z.string().uuid() })).query(({ input }) => service.getById(input.id)),
    create: protectedProcedure
      .input(
        z.object({
          workDate: z.string().regex(dateYmd),
          workTypeId: z.string().uuid(),
          volume: z.union([z.string(), z.number()]).refine((v) => Number(v) > 0),
          unit: z.string().trim().min(1).max(32).optional(),
          executorFullName: z.string().trim().min(1).max(255),
          notes: z.string().max(2000).nullable().optional(),
        }),
      )
      .mutation(({ ctx, input }) => service.create({ ...input, currentUserId: ctx.currentUser!.id })),
    update: protectedProcedure
      .input(
        z.object({
          id: z.string().uuid(),
          version: z.number().int().positive(),
          workDate: z.string().regex(dateYmd).optional(),
          workTypeId: z.string().uuid().optional(),
          volume: z.union([z.string(), z.number()]).refine((v) => Number(v) > 0).optional(),
          unit: z.string().trim().min(1).max(32).optional(),
          executorFullName: z.string().trim().min(1).max(255).optional(),
          notes: z.string().max(2000).nullable().optional(),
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
