import { z } from 'zod';
import { protectedProcedure, router } from '../../trpc/trpc.procedures';
import { WorkTypesService } from './work-types.service';

export const createWorkTypesRouter = (service: WorkTypesService) =>
  router({
    list: protectedProcedure
      .input(z.object({ includeInactive: z.boolean().optional() }).optional())
      .query(async ({ input }) => {
        const rows = await service.list(input?.includeInactive ?? false);
        return rows.map((r) => ({ id: r.id, name: r.name, defaultUnit: r.defaultUnit, isActive: r.isActive }));
      }),
    create: protectedProcedure
      .input(
        z.object({
          name: z.string().trim().min(1).max(255),
          defaultUnit: z.string().trim().min(1).max(32),
        }),
      )
      .mutation(({ input }) => service.create(input)),
    update: protectedProcedure
      .input(
        z.object({
          id: z.string().uuid(),
          name: z.string().trim().min(1).max(255).optional(),
          defaultUnit: z.string().trim().min(1).max(32).optional(),
          isActive: z.boolean().optional(),
        }),
      )
      .mutation(({ input }) => {
        const { id, ...rest } = input;
        return service.update(id, rest);
      }),
    disable: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(({ input }) => service.disable(input.id)),
  });
