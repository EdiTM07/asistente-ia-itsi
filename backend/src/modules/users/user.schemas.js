import { z } from 'zod';

export const createUserBodySchema = z.object({
  email: z.string().trim().email('Debe ingresar un correo electrónico válido.'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.').max(128),
  fullName: z.string().trim().min(2, 'El nombre completo es obligatorio.').max(120),
  role: z.enum(['admin', 'staff'], {
    error: 'El rol debe ser admin o staff.',
  }),
});

export const userIdParamsSchema = z.object({
  id: z.string().uuid('El identificador de usuario no es un UUID válido.'),
});

export const updateUserBodySchema = z
  .object({
    fullName: z.string().trim().min(2, 'El nombre completo es obligatorio.').max(120).optional(),
    role: z.enum(['admin', 'staff']).optional(),
    isActive: z.boolean().optional(),
    password: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres.')
      .max(128)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debe enviar al menos un campo para actualizar.',
  });
