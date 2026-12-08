import { z } from 'zod';

export const listAuditQuerySchema = z.object({
  action: z.string().trim().max(80).optional(),
  entity: z.string().trim().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});
