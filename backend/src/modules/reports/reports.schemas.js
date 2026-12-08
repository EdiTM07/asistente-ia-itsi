import { z } from 'zod';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function daysBetween(fromStr, toStr) {
  const a = new Date(`${fromStr}T00:00:00Z`).getTime();
  const b = new Date(`${toStr}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

const baseRangeFields = {
  from: z.string().regex(DATE_RE, 'La fecha "from" debe tener formato AAAA-MM-DD.').optional(),
  to: z.string().regex(DATE_RE, 'La fecha "to" debe tener formato AAAA-MM-DD.').optional(),
  area: z.enum(['Secretaría', 'Financiero', 'Otro']).optional(),
  compare: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

function refineDateRange(data, ctx) {
  if (data.from && data.to) {
    const diff = daysBetween(data.from, data.to);
    if (diff < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La fecha "to" debe ser mayor o igual a "from".',
        path: ['to'],
      });
    } else if (diff > 365) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'El rango máximo permitido es de 365 días.',
        path: ['to'],
      });
    }
  }
}

export const reportQuerySchema = z.object(baseRangeFields).superRefine(refineDateRange);

export const reportExportQuerySchema = z
  .object({
    ...baseRangeFields,
    format: z.enum(['csv', 'xlsx']).default('csv'),
    tab: z
      .enum(['executive', 'usage', 'topics', 'gaps', 'tickets', 'satisfaction', 'documents', 'ai'])
      .default('executive'),
  })
  .superRefine(refineDateRange);

export const aiSummaryBodySchema = z
  .object({
    from: z.string().regex(DATE_RE).optional(),
    to: z.string().regex(DATE_RE).optional(),
    area: z.enum(['Secretaría', 'Financiero', 'Otro']).optional(),
  })
  .superRefine(refineDateRange);
