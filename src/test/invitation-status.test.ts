import { describe, expect, it } from 'vitest'
import { buildInvitationUrl, buildRecoveryUrl, invitationStatus } from '@/features/invitations/status'

const NOW = new Date('2026-12-08T12:00:00Z')
const future = '2026-12-10T12:00:00Z'
const past = '2026-12-01T12:00:00Z'

describe('invitationStatus', () => {
  it('pendiente: vigente, sin usar ni revocar', () => {
    expect(invitationStatus({ accepted_at: null, revoked_at: null, expires_at: future }, NOW)).toBe('pending')
  })

  it('caducada cuando la fecha ya pasó (incluido el instante exacto)', () => {
    expect(invitationStatus({ accepted_at: null, revoked_at: null, expires_at: past }, NOW)).toBe('expired')
    expect(invitationStatus({ accepted_at: null, revoked_at: null, expires_at: NOW.toISOString() }, NOW)).toBe('expired')
  })

  it('usada tiene prioridad sobre caducada', () => {
    expect(invitationStatus({ accepted_at: past, revoked_at: null, expires_at: past }, NOW)).toBe('accepted')
  })

  it('revocada tiene prioridad sobre caducada', () => {
    expect(invitationStatus({ accepted_at: null, revoked_at: past, expires_at: past }, NOW)).toBe('revoked')
  })
})

describe('enlaces', () => {
  it('arma el enlace de invitación sin barras duplicadas', () => {
    expect(buildInvitationUrl('https://club.vercel.app/', 'abc')).toBe('https://club.vercel.app/invitacion/abc')
  })

  it('codifica el token de recuperación en la URL', () => {
    expect(buildRecoveryUrl('https://club.vercel.app', 'a b&c')).toBe('https://club.vercel.app/recuperar?token=a%20b%26c')
  })
})
