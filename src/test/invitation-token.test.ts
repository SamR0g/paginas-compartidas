import { describe, expect, it } from 'vitest'
import {
  generateInvitationToken,
  hashInvitationToken,
  isWellFormedToken,
} from '../../supabase/functions/_shared/invitation-token'

describe('tokens de invitación', () => {
  it('genera tokens de 43 caracteres base64url', () => {
    const token = generateInvitationToken()
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(isWellFormedToken(token)).toBe(true)
  })

  it('no repite tokens', () => {
    const tokens = new Set(Array.from({ length: 500 }, generateInvitationToken))
    expect(tokens.size).toBe(500)
  })

  it('rechaza formatos inválidos', () => {
    expect(isWellFormedToken('corto')).toBe(false)
    expect(isWellFormedToken('a'.repeat(44))).toBe(false)
    expect(isWellFormedToken('a'.repeat(42) + '!')).toBe(false)
    expect(isWellFormedToken(undefined)).toBe(false)
    expect(isWellFormedToken(123)).toBe(false)
  })

  it('el hash es SHA-256 hexadecimal, determinista y distinto del token', async () => {
    // Vector conocido: SHA-256("abc")
    expect(await hashInvitationToken('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')

    const token = generateInvitationToken()
    const hash = await hashInvitationToken(token)
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(hash).not.toContain(token)
    expect(await hashInvitationToken(token)).toBe(hash)
  })
})
