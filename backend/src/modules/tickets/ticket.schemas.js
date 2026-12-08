import { z } from 'zod';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const createTicketBodySchema = z
  .object({
    sessionId: z.string().uuid('sessionId debe ser un UUID válido.').optional(),
    summary: z
      .string()
      .trim()
      .min(10, 'El resumen debe tener al menos 10 caracteres.')
      .max(1000, 'El resumen no puede superar los 1000 caracteres.'),
    contactName: z.string().trim().max(120).optional().or(z.literal('')),
    contactInfo: z.string().trim().max(160).optional().or(z.literal('')),
    consent: z.boolean().default(false),
  })
  .refine(
    (data) => {
      const hasContact = Boolean(data.contactInfo && data.contactInfo.trim().length > 0);
      return !hasContact || data.consent === true;
    },
    {
      message: 'Debe aceptar el consentimiento para proporcionar datos de contacto.',
      path: ['consent'],
    },
  );

export const ticketCodeParamsSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^ITSI-\d{4}-\d{4,}$/, 'El código de ticket debe tener formato ITSI-AAAA-NNNN.'),
});

export const ticketIdParamsSchema = z.object({
  id: z.string().uuid('El identificador del ticket no es un UUID válido.'),
});

export const listTicketsQuerySchema = z.object({
  status: z.enum(['abierto', 'en_proceso', 'cerrado']).optional(),
  suggestedArea: z.enum(['Secretaría', 'Financiero', 'Otro']).optional(),
  from: z.string().regex(DATE_REGEX).optional(),
  to: z.string().regex(DATE_REGEX).optional(),
  code: z.string().trim().max(40).optional(),
});

export const updateTicketBodySchema = z
  .object({
    status: z.enum(['abierto', 'en_proceso', 'cerrado']).optional(),
    assignedTo: z.string().uuid().nullable().optional(),
    resolutionNote: z.string().trim().max(2000).nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Debe enviar al menos un campo para actualizar el ticket.',
  });
