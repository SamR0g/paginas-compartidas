import { z } from 'zod'
import { fullNameSchema } from '@/features/auth/schema'

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,24}$/, 'Usa de 3 a 24 caracteres: letras minúsculas, números o guion bajo.')

export const profileSchema = z.object({
  full_name: fullNameSchema,
  username: usernameSchema,
  bio: z.string().trim().max(500, 'Máximo 500 caracteres.'),
  favorite_author: z.string().trim().max(120, 'Máximo 120 caracteres.'),
  favorite_book_title: z.string().trim().max(160, 'Máximo 160 caracteres.'),
})
export type ProfileFormValues = z.infer<typeof profileSchema>
