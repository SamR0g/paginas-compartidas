import { describe, expect, it } from 'vitest'
import { countdownTo, isWritingSeason, openDateFor, opensInLabel, seasonYear } from '@/features/letters/season'
import { describeDesign, songLinks } from '@/features/letters/options'

describe('temporada de cartas', () => {
  it('enero pertenece a la temporada del diciembre anterior', () => {
    expect(seasonYear(new Date('2026-12-17T12:00:00Z'))).toBe(2026)
    expect(seasonYear(new Date('2027-01-03T12:00:00Z'))).toBe(2026)
    // 31 dic 23:00 en Guadalajara ya es 1 ene en UTC, pero sigue siendo 2026
    expect(seasonYear(new Date('2027-01-01T05:00:00Z'))).toBe(2026)
  })

  it('las cartas se abren el 31 de diciembre a medianoche de Guadalajara', () => {
    expect(openDateFor(2026).toISOString()).toBe('2026-12-31T06:00:00.000Z')
  })

  it('se puede escribir del 1 de diciembre al 6 de enero', () => {
    expect(isWritingSeason(new Date('2026-11-30T12:00:00Z'))).toBe(false)
    expect(isWritingSeason(new Date('2026-12-01T12:00:00Z'))).toBe(true)
    expect(isWritingSeason(new Date('2027-01-06T20:00:00Z'))).toBe(true)
    expect(isWritingSeason(new Date('2027-01-07T12:00:00Z'))).toBe(false)
  })

  it('cuenta regresiva', () => {
    const c = countdownTo(openDateFor(2026), new Date('2026-12-17T06:00:00Z'))
    expect(c).toMatchObject({ days: 14, hours: 0, minutes: 0, seconds: 0, done: false })
    expect(countdownTo(openDateFor(2026), new Date('2027-01-01T00:00:00Z')).done).toBe(true)
    expect(opensInLabel(openDateFor(2026), new Date('2026-12-17T06:00:00Z'))).toBe('en 14 días')
    expect(opensInLabel(openDateFor(2026), new Date('2026-12-30T05:00:00Z'))).toBe('mañana')
  })
})

describe('sobres', () => {
  it('describe el diseño elegido', () => {
    expect(describeDesign({ shape: 'classic', paper: 'cotton', color: 'rose', seal: 'wax' })).toBe('Sobre clásico, papel algodón color rosa, sello de cera')
    expect(describeDesign({ shape: 'postcard', paper: 'kraft', color: 'sage', seal: 'star' })).toBe('Postal, papel kraft color salvia, estrella dorada')
  })

  it('arma ligas de búsqueda de la canción', () => {
    expect(songLinks('Feliz Navidad', 'José Feliciano').spotify).toBe('https://open.spotify.com/search/Feliz%20Navidad%20Jos%C3%A9%20Feliciano')
  })
})
