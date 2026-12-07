import { z } from 'zod';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const keyFactIdParamsSchema = z.object({
  id: z.string().uuid('El identificador del dato clave no es un UUID válido.'),
});

export const createKeyFactBodySchema = z
  .object({
    documentId: z.string().uuid().nullable().optional(),
    topic: z.string().trim().min(2, 'El tema es obligatorio.').max(150),
    factLabel: z.string().trim().min(2, 'La etiqueta es obligatoria.').max(150),
    factValue: z.string().trim().min(1, 'El valor es obligatorio.').max(500),
    validFrom: z.string().regex(DATE_REGEX).nullable().optional(),
    validTo: z.string().regex(DATE_REGEX).nullable().optional(),
    isSample: z.boolean().optional(),
  })
  .refine((d) => !d.validFrom || !d.validTo || d.validTo >= d.validFrom, {
    message: 'validTo debe ser mayor o igual a validFrom.',
    path: ['validTo'],
  });

export const updateKeyFactBodySchema = z
  .object({
    documentId: z.string().uuid().nullable().optional(),
    topic: z.string().trim().min(2).max(150).optional(),
    factLabel: z.string().trim().min(2).max(150).optional(),
    factValue: z.string().trim().min(1).max(500).optional(),
    validFrom: z.string().regex(DATE_REGEX).nullable().optional(),
    validTo: z.string().regex(DATE_REGEX).nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Debe enviar al menos un campo para actualizar.',
  });
