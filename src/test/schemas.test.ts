import { describe, expect, it } from 'vitest'
import { acceptInvitationSchema, loginSchema, newPasswordSchema } from '@/features/auth/schema'
import { profileSchema, usernameSchema } from '@/features/profile/schema'
import { firstName, greetingForHour, initials } from '@/utils/format'

describe('contraseñas y cuentas', () => {
  const valid = { full_name: 'Ana Pérez', email: 'ana@correo.com', password: 'una-clave-larga', confirm: 'una-clave-larga' }

  it('acepta una invitación válida', () => {
    expect(acceptInvitationSchema.safeParse(valid).success).toBe(true)
  })

  it('exige al menos 10 caracteres', () => {
    expect(acceptInvitationSchema.safeParse({ ...valid, password: 'corta', confirm: 'corta' }).success).toBe(false)
  })

  it('rechaza contraseñas de más de 72 caracteres (límite de bcrypt)', () => {
    const long = 'a'.repeat(73)
    expect(newPasswordSchema.safeParse({ password: long, confirm: long }).success).toBe(false)
  })

  it('exige que las contraseñas coincidan y lo reporta en "confirm"', () => {
    const result = acceptInvitationSchema.safeParse({ ...valid, confirm: 'otra-distinta' })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues[0]?.path).toEqual(['confirm'])
  })

  it('valida y recorta el correo', () => {
    expect(loginSchema.safeParse({ email: 'no-es-correo', password: 'x' }).success).toBe(false)
    const ok = loginSchema.safeParse({ email: '  ana@correo.com ', password: 'x' })
    expect(ok.success && ok.data.email).toBe('ana@correo.com')
  })
})

describe('perfil', () => {
  it('normaliza el nombre de usuario a minúsculas', () => {
    const r = usernameSchema.safeParse(' Ana_Lee ')
    expect(r.success && r.data).toBe('ana_lee')
  })

  it.each(['ab', 'a'.repeat(25), 'con espacio', 'ñandú', 'punto.no', 'guion-no'])('rechaza el usuario "%s"', (name) => {
    expect(usernameSchema.safeParse(name).success).toBe(false)
  })

  it('limita la biografía a 500 caracteres', () => {
    const base = { full_name: 'Ana', username: 'ana', favorite_author: '', favorite_book_title: '' }
    expect(profileSchema.safeParse({ ...base, bio: 'x'.repeat(500) }).success).toBe(true)
    expect(profileSchema.safeParse({ ...base, bio: 'x'.repeat(501) }).success).toBe(false)
  })
})

describe('formato', () => {
  it('saluda según la hora', () => {
    expect(greetingForHour(4)).toBe('Buenas noches')
    expect(greetingForHour(5)).toBe('Buenos días')
    expect(greetingForHour(11)).toBe('Buenos días')
    expect(greetingForHour(12)).toBe('Buenas tardes')
    expect(greetingForHour(19)).toBe('Buenas tardes')
    expect(greetingForHour(20)).toBe('Buenas noches')
  })

  it('obtiene primer nombre e iniciales', () => {
    expect(firstName('  María José López ')).toBe('María')
    expect(initials('María José López')).toBe('ML')
    expect(initials('Beto')).toBe('B')
    expect(initials('')).toBe('?')
  })
})
