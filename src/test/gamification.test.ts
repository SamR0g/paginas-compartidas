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
      text: 'Ganaste la insignia «Primer libro»', to: '/pasaporte',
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
