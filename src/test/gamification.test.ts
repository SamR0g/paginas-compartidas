import { describe, expect, it } from 'vitest'
import { describeNotification } from '@/features/notifications/describe'
import { challengeStatus, currentStreak } from '@/features/gamification/logic'
import { formatDateOnly, todayISO } from '@/utils/format'
import type { AppNotification } from '@/types'

const base: AppNotification = {
  id: '1', type: 'post', post_id: null, book_id: null, challenge_id: null, badge_key: null,
  created_at: '2026-12-08T00:00:00Z', read_at: null, actor: { full_name: 'Ana Pérez', username: 'ana' }, book: null, challenge: null, meeting: null, poll: null, announcement: null,
}

describe('describeNotification', () => {
  it('describe cada tipo y enlaza al lugar correcto', () => {
    expect(describeNotification({ ...base, type: 'post', book_id: 'b1', book: { title: 'Demian' } })).toEqual({
      text: 'Ana Pérez publicó sobre «Demian»', to: '/libros/b1',
    })
    expect(describeNotification({ ...base, type: 'post' }).to).toBe('/comunidad')
    expect(describeNotification({ ...base, type: 'comment' }).text).toBe('Ana Pérez comentó tu publicación')
    expect(describeNotification({ ...base, type: 'like' }).text).toBe('A Ana Pérez le gustó tu publicación')
    expect(describeNotification({ ...base, type: 'progress_shared', book_id: 'b2', book: { title: 'It' } })).toEqual({
      text: 'Ana Pérez compartió su avance en «It»', to: '/libros/b2',
    })
    expect(describeNotification({ ...base, type: 'badge', actor: null, badge_key: 'first_book' })).toEqual({
      text: 'Ganaste la insignia «Primera página»', to: '/pasaporte',
    })
    expect(describeNotification({ ...base, type: 'challenge', actor: null, challenge: { title: 'Verano' } })).toEqual({
      text: 'Nuevo reto: «Verano»', to: '/retos',
    })
  })
  it('describe anuncios, reuniones y votaciones', () => {
    expect(describeNotification({ ...base, type: 'meeting', actor: null, meeting: { title: 'Club de diciembre' } })).toEqual({
      text: 'Nueva reunión: «Club de diciembre»', to: '/reuniones',
    })
    expect(describeNotification({ ...base, type: 'poll', actor: null, poll: { title: 'Próxima lectura' } }).to).toBe('/votaciones')
    expect(describeNotification({ ...base, type: 'announcement', actor: null, announcement: { title: 'Hola' } }).text).toBe('Anuncio: «Hola»')
  })
  it('tolera autor borrado e insignia desconocida', () => {
    expect(describeNotification({ ...base, type: 'comment', actor: null }).text).toBe('Alguien comentó tu publicación')
    expect(describeNotification({ ...base, type: 'badge', actor: null, badge_key: 'nueva' }).text).toBe('Ganaste una insignia')
  })
})

describe('challengeStatus', () => {
  const c = { starts_on: '2026-12-10', ends_on: '2026-12-20' }
  it('clasifica por fecha (extremos incluidos)', () => {
    expect(challengeStatus(c, '2026-12-09')).toBe('upcoming')
    expect(challengeStatus(c, '2026-12-10')).toBe('active')
    expect(challengeStatus(c, '2026-12-20')).toBe('active')
    expect(challengeStatus(c, '2026-12-21')).toBe('ended')
  })
})

describe('currentStreak', () => {
  it('cuenta días seguidos hasta hoy', () => {
    expect(currentStreak(['2026-12-06', '2026-12-07', '2026-12-08'], '2026-12-08')).toBe(3)
  })
  it('sigue viva si lo último fue ayer; se rompe si hay hueco', () => {
    expect(currentStreak(['2026-12-06', '2026-12-07'], '2026-12-08')).toBe(2)
    expect(currentStreak(['2026-12-05'], '2026-12-08')).toBe(0)
    expect(currentStreak(['2026-12-03', '2026-12-05', '2026-12-08'], '2026-12-08')).toBe(1)
    expect(currentStreak([], '2026-12-08')).toBe(0)
  })
  it('cruza el cambio de mes', () => {
    expect(currentStreak(['2026-11-30', '2026-12-01'], '2026-12-01')).toBe(2)
  })
})

describe('fechas', () => {
  it('todayISO usa la zona del club', () => {
    expect(todayISO(new Date('2026-12-09T03:00:00Z'))).toBe('2026-12-08')
  })
  it('formatDateOnly no se desfasa un día', () => {
    expect(formatDateOnly('2026-12-08')).toMatch(/8/)
    expect(formatDateOnly('2026-12-08')).toMatch(/2026/)
  })
})

import { BADGES, BADGE_BY_KEY } from '@/features/gamification/badges'
import { groupByDay, monthGrid, shiftMonth } from '@/features/gamification/calendar'

describe('catálogo de insignias', () => {
  it('claves únicas y con rareza, descripción e ícono', () => {
    expect(new Set(BADGES.map((b) => b.key)).size).toBe(BADGES.length)
    expect(BADGES.length).toBeGreaterThanOrEqual(19)
    for (const b of BADGES) {
      expect(b.description.length).toBeGreaterThan(5)
      expect(['common', 'rare', 'epic']).toContain(b.rarity)
    }
    expect(BADGE_BY_KEY.streak_30.rarity).toBe('epic')
  })
})

describe('monthGrid', () => {
  it('diciembre 2026 empieza en martes y llena semanas completas', () => {
    const weeks = monthGrid(2026, 12)
    expect(weeks.every((w) => w.length === 7)).toBe(true)
    const flat = weeks.flat()
    expect(flat[0]).toMatchObject({ date: '2026-11-29', inMonth: false })
    expect(flat.find((c) => c.date === '2026-12-01')).toMatchObject({ inMonth: true, day: 1 })
    expect(flat.filter((c) => c.inMonth)).toHaveLength(31)
  })
  it('febrero 2026 cabe en 4 semanas exactas', () => {
    expect(monthGrid(2026, 2)).toHaveLength(4)
  })
})

describe('shiftMonth', () => {
  it('cruza el cambio de año', () => {
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 })
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 })
  })
})

describe('groupByDay', () => {
  const book = (id: string) => ({ id, title: `Libro ${id}`, cover_url: null })
  it('agrupa por día y conserva la última página de cada libro', () => {
    const out = groupByDay([
      { day: '2026-12-08', page: 10, logged_at: '2026-12-08T10:00:00Z', book: book('a') },
      { day: '2026-12-08', page: 40, logged_at: '2026-12-08T20:00:00Z', book: book('a') },
      { day: '2026-12-08', page: 5, logged_at: '2026-12-08T21:00:00Z', book: book('b') },
      { day: '2026-12-09', page: 7, logged_at: '2026-12-09T10:00:00Z', book: book('a') },
      { day: '2026-12-09', page: 1, logged_at: '2026-12-09T11:00:00Z', book: null },
    ])
    expect(out['2026-12-08']).toHaveLength(2)
    expect(out['2026-12-08']?.find((b) => b.id === 'a')?.lastPage).toBe(40)
    expect(out['2026-12-09']).toHaveLength(1)
  })
})

import { clubDay } from '@/features/club/logic'
describe('clubDay', () => {
  it('usa la hora del club (UTC-6)', () => {
    expect(clubDay('2026-12-10T03:00:00+00:00')).toBe('2026-12-09')
    expect(clubDay('2026-12-10T12:00:00Z')).toBe('2026-12-10')
  })
})
