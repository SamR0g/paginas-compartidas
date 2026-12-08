import { describe, expect, it } from 'vitest'
import { timeAgo } from '@/utils/format'

describe('timeAgo', () => {
  const now = new Date('2026-12-08T20:00:00Z')
  it('expresa lo reciente en minutos, horas y días', () => {
    expect(timeAgo('2026-12-08T19:59:40Z', now)).toBe('justo ahora')
    expect(timeAgo('2026-12-08T19:55:00Z', now)).toBe('hace 5 min')
    expect(timeAgo('2026-12-08T17:00:00Z', now)).toBe('hace 3 h')
    expect(timeAgo('2026-12-06T20:00:00Z', now)).toBe('hace 2 d')
  })
  it('pasada una semana muestra la fecha', () => {
    expect(timeAgo('2026-11-01T20:00:00Z', now)).toMatch(/2026/)
  })
  it('no falla con fechas futuras (reloj desfasado)', () => {
    expect(timeAgo('2026-12-08T20:05:00Z', now)).toBe('justo ahora')
  })
})
