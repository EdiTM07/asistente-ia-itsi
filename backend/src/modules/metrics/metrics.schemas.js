import { z } from 'zod';

export const timeseriesQuerySchema = z.object({
  range: z.enum(['7d', '14d', '30d']).default('14d'),
});

export const unansweredQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const questionMessageIdParamsSchema = z.object({
  id: z.string().uuid('El identificador del mensaje no es un UUID válido.'),
});
