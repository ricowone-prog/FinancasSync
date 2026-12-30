import { z } from 'zod';
import { nameSchema } from '../../shared/validation.js';
import { emailSchema } from '../auth/schemas.js';

export const createUserSchema = z.strictObject({
  name: nameSchema,
  email: emailSchema,
  role: z.enum(['gestor', 'usuario']).default('usuario'),
});

export const updateUserSchema = z.strictObject({
  name: nameSchema.optional(),
  role: z.enum(['gestor', 'usuario']).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(200).optional(),
});