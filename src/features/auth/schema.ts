import { z } from 'zod'

export const MIN_PASSWORD_LENGTH = 10
export const MAX_PASSWORD_LENGTH = 72

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Escribe tu correo.')
  .max(254, 'El correo es demasiado largo.')
  .pipe(z.email('Escribe un correo válido.'))

export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Usa al menos ${MIN_PASSWORD_LENGTH} caracteres.`)
  .max(MAX_PASSWORD_LENGTH, `Usa máximo ${MAX_PASSWORD_LENGTH} caracteres.`)

export const fullNameSchema = z
  .string()
  .trim()
  .min(1, 'Escribe tu nombre.')
  .max(80, 'Máximo 80 caracteres.')

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Escribe tu contraseña.'),
})
export type LoginValues = z.infer<typeof loginSchema>

export const acceptInvitationSchema = z
  .object({
    full_name: fullNameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Las contraseñas no coinciden.' })
export type AcceptInvitationValues = z.infer<typeof acceptInvitationSchema>

export const newPasswordSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Las contraseñas no coinciden.' })
export type NewPasswordValues = z.infer<typeof newPasswordSchema>
