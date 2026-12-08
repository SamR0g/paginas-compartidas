import { describe, expect, it, vi } from 'vitest'

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }))

import { localInputToISO, pollState, splitMeetings, votePercent } from '@/features/club/logic'
import { summarizeShelf } from '@/features/dashboard/summary'
import { isItemActive } from '@/components/navigation/nav-items'
import type { ShelfEntry } from '@/features/library/api'

const now = new Date('2026-12-08T20:00:00Z')

describe('pollState', () => {
  it('distingue próxima, abierta y cerrada', () => {
    expect(pollState({ starts_at: '2026-12-09T00:00:00Z', closes_at: '2026-12-12T00:00:00Z' }, now)).toBe('upcoming')
    expect(pollState({ starts_at: '2026-12-01T00:00:00Z', closes_at: '2026-12-12T00:00:00Z' }, now)).toBe('open')
    expect(pollState({ starts_at: '2026-12-01T00:00:00Z', closes_at: '2026-12-08T20:00:00Z' }, now)).toBe('closed')
  })
})

describe('votePercent', () => {
  it('redondea y evita dividir entre cero', () => {
    expect(votePercent(1, 3)).toBe(33)
    expect(votePercent(2, 3)).toBe(67)
    expect(votePercent(0, 0)).toBe(0)
  })
})

describe('splitMeetings', () => {
  it('separa próximas (por cercanía) de historial y excluye canceladas', () => {
    const list = [
      { id: 'a', starts_at: '2026-12-20T18:00:00Z', cancelled_at: null },
      { id: 'b', starts_at: '2026-12-10T18:00:00Z', cancelled_at: null },
      { id: 'c', starts_at: '2026-12-12T18:00:00Z', cancelled_at: '2026-12-01T00:00:00Z' },
      { id: 'd', starts_at: '2026-11-01T18:00:00Z', cancelled_at: null },
    ]
    const { upcoming, past } = splitMeetings(list, now)
    expect(upcoming.map((m) => m.id)).toEqual(['b', 'a'])
    expect(past.map((m) => m.id)).toEqual(['c', 'd'])
  })
  it('una reunión que empezó hace poco sigue como próxima', () => {
    const { upcoming } = splitMeetings([{ starts_at: '2026-12-08T19:00:00Z', cancelled_at: null }], now)
    expect(upcoming).toHaveLength(1)
  })
})

describe('localInputToISO', () => {
  it('convierte hora de Guadalajara (UTC-6) a UTC', () => {
    expect(localInputToISO('2026-12-10T18:30')).toBe('2026-12-11T00:30:00.000Z')
  })
})

describe('summarizeShelf', () => {
  const entry = (status: ShelfEntry['status'], finished_at: string | null): ShelfEntry =>
    ({ status, finished_at, book_id: status + (finished_at ?? '') }) as ShelfEntry
  it('cuenta leyendo, leídos este año y pendientes', () => {
    const s = summarizeShelf(
      [entry('reading', null), entry('read', '2026-03-01'), entry('read', '2025-12-31'), entry('want_to_read', null), entry('want_to_read', null)],
      '2026',
    )
    expect(s.reading).toHaveLength(1)
    expect(s.finishedThisYear).toBe(1)
    expect(s.wantToRead).toBe(2)
  })
})

describe('isItemActive', () => {
  const club = { to: '/reuniones', label: 'Club', icon: (() => null) as never, also: ['/votaciones', '/retos'] }
  it('marca activo el grupo Club en sus rutas hermanas', () => {
    expect(isItemActive(club, '/votaciones')).toBe(true)
    expect(isItemActive(club, '/retos')).toBe(true)
    expect(isItemActive(club, '/comunidad')).toBe(false)
  })
  it('el inicio solo coincide exacto', () => {
    expect(isItemActive({ to: '/', label: 'Inicio', icon: (() => null) as never, end: true }, '/libros')).toBe(false)
  })
})
