import { z } from 'zod';

export const loginBodySchema = z.object({
  email: z.string().trim().email('Debe ingresar un correo electrónico válido.'),
  password: z.string().min(1, 'La contraseña es obligatoria.').max(128),
});
