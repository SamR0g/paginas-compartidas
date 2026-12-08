import { describe, expect, it } from 'vitest'
import { clampPage, progressPercent, statusAfterProgress } from '@/features/library/progress'

describe('progressPercent', () => {
  it('calcula el porcentaje y acota a 0-100', () => {
    expect(progressPercent(50, 200)).toBe(25)
    expect(progressPercent(300, 200)).toBe(100)
    expect(progressPercent(0, 200)).toBe(0)
  })
  it('devuelve null si no se conoce el total', () => {
    expect(progressPercent(10, null)).toBeNull()
    expect(progressPercent(null, 100)).toBeNull()
    expect(progressPercent(10, 0)).toBeNull()
  })
})

describe('clampPage', () => {
  it('limita a 0..total', () => {
    expect(clampPage(-5, 100)).toBe(0)
    expect(clampPage(150, 100)).toBe(100)
    expect(clampPage(42.9, 100)).toBe(42)
    expect(clampPage(Number.NaN, 100)).toBe(0)
    expect(clampPage(99999, null)).toBe(20000)
  })
})

describe('statusAfterProgress', () => {
  it('avanzar pasa a leyendo, llegar al final a leído', () => {
    expect(statusAfterProgress('want_to_read', 10, 300)).toBe('reading')
    expect(statusAfterProgress('abandoned', 10, 300)).toBe('reading')
    expect(statusAfterProgress('reading', 300, 300)).toBe('read')
  })
  it('no cambia en los demás casos', () => {
    expect(statusAfterProgress('reading', 10, 300)).toBe('reading')
    expect(statusAfterProgress('want_to_read', 0, 300)).toBe('want_to_read')
    expect(statusAfterProgress('read', 10, null)).toBe('read')
  })
})
