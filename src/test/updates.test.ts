import { describe, expect, it, vi } from 'vitest'
vi.mock('virtual:pwa-register', () => ({ registerSW: () => async () => {} }))
import { isChunkLoadError } from '@/app/updates'

describe('detección de archivos de versiones anteriores', () => {
  it('reconoce los errores de Chrome, Safari y Firefox', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://x/assets/MeetingsPage-DWfMKyLX.js'))).toBe(true)
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true)
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module'))).toBe(true)
  })
  it('no confunde otros errores', () => {
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false)
    expect(isChunkLoadError(null)).toBe(false)
  })
})
