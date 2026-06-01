import { z } from 'zod';

export const createWorkTypeInputSchema = z.object({
  name: z.string().trim().min(1).max(255),
  defaultUnit: z.string().trim().min(1).max(32),
});
