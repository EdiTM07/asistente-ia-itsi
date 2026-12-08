import { z } from 'zod';

export const chatBodySchema = z.object({
  sessionId: z.string().uuid('sessionId debe ser un UUID válido.'),
  question: z
    .string()
    .trim()
    .min(1, 'La pregunta no puede estar vacía.')
    .max(2000, 'La pregunta excede el límite máximo permitido.'),
  channel: z.enum(['web', 'embed']).default('web'),
});

export const ratingParamsSchema = z.object({
  messageId: z.string().uuid('messageId debe ser un UUID válido.'),
});

export const ratingBodySchema = z.object({
  rating: z.union([z.literal(1), z.literal(-1)], {
    error: 'La calificación debe ser 1 (útil) o -1 (no útil).',
  }),
});
