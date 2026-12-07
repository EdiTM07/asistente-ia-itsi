import { z } from 'zod';

export const questionIdParamsSchema = z.object({
  id: z.string().uuid('El identificador de pregunta no es un UUID válido.'),
});

export const createQuestionBodySchema = z.object({
  text: z
    .string()
    .trim()
    .min(5, 'La pregunta sugerida debe tener al menos 5 caracteres.')
    .max(200, 'La pregunta sugerida no puede superar los 200 caracteres.'),
  position: z.number().int().min(0).max(1000).optional(),
  isActive: z.boolean().optional(),
});

export const updateQuestionBodySchema = z
  .object({
    text: z.string().trim().min(5).max(200).optional(),
    position: z.number().int().min(0).max(1000).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debe enviar al menos un campo para actualizar.',
  });
