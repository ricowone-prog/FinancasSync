import { z } from 'zod';

const DATA_URL_RE =
  /^data:image\/(png|jpeg|jpg|svg\+xml|webp|x-icon|vnd\.microsoft\.icon);base64,[A-Za-z0-9+/=]+$/;

const imageDataUrlSchema = z
  .string()
  .max(1_200_000, 'Imagem muito grande (máximo ~900 KB)')
  .regex(DATA_URL_RE, 'Imagem inválida');

export const updateSettingsSchema = z.strictObject({
  appName: z.string().trim().min(1).max(60).optional(),
  appLogo: imageDataUrlSchema.nullable().optional(),
  appFavicon: imageDataUrlSchema.nullable().optional(),
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;