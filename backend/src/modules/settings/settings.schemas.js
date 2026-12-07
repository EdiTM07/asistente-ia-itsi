import { z } from 'zod';

export const updateSettingsBodySchema = z
  .object({
    similarity_threshold: z.number().min(0.1).max(0.95).optional(),
    similarity_high: z.number().min(0.1).max(0.99).optional(),
    retrieval_top_k: z.number().int().min(1).max(12).optional(),
    chat_temperature: z.number().min(0).max(1).optional(),
    max_question_chars: z.number().int().min(50).max(2000).optional(),
    rate_limit_chat_per_window: z.number().int().min(1).max(500).optional(),
    welcome_message: z.string().trim().min(5).max(1000).optional(),
    legal_notice: z.string().trim().min(5).max(1000).optional(),
    consent_text: z.string().trim().min(5).max(1500).optional(),
    system_prompt: z.string().trim().min(20).max(5000).optional(),
    webhook_url: z
      .string()
      .trim()
      .refine((v) => v === '' || /^https?:\/\/.+/.test(v), {
        message: 'La URL del webhook debe estar vacía o iniciar con http:// o https://.',
      })
      .optional(),
    webhook_timeout_ms: z.number().int().min(1000).max(30000).optional(),
    retention_days_messages: z.number().int().min(7).max(3650).optional(),
    show_demo_notice: z.boolean().optional(),
    institution_name: z.string().trim().min(2).max(200).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debe enviar al menos un parámetro de configuración para actualizar.',
  });
