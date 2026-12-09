import { describe, expect, it } from 'vitest'
import { buildSlides } from '@/features/stats/wrapped'
import type { ClubStats } from '@/features/stats/api'

const base: ClubStats = {
  year: 2026, members: 3, books_finished: 0, distinct_books: 0, readers: 0, pages: 0, avg_rating: null,
  top_books: [], best_rated: [], longest_book: null, genres: [], authors: [],
  monthly: Array.from({ length: 12 }, (_, i) => ({ month: i + 1, books: 0, pages: 0 })),
  top_members: [], posts: 0, reviews: 0, comments: 0, meetings: [], challenges: [],
}

describe('buildSlides', () => {
  it('sin lecturas solo muestra portada y un aviso', () => {
    const s = buildSlides(base)
    expect(s).toHaveLength(2)
    expect(s[0]?.title).toContain('2026')
  })
  it('con datos arma las diapositivas y omite las vacías', () => {
    const s = buildSlides({
      ...base, books_finished: 3, pages: 1122, readers: 2,
      top_books: [{ book_id: 'a', title: 'Demian', authors: ['Hesse'], cover_url: null, readers: 2, avg_rating: null }],
      genres: [{ name: 'Sin género', count: 3 }],
      monthly: base.monthly.map((m) => (m.month === 12 ? { ...m, books: 3 } : m)),
    })
    const eyebrows = s.map((x) => x.eyebrow)
    expect(eyebrows).toContain('El más leído')
    expect(eyebrows).toContain('Mes más lector')
    expect(eyebrows).not.toContain('Género favorito')
    expect(s.find((x) => x.eyebrow === 'Mes más lector')?.title).toBe('Diciembre')
  })
})

import { roulettePool, spinDelays } from '@/features/library/roulette'
describe('ruleta', () => {
  const book = (id: string) => ({ id, title: id }) as never
  const entry = (book_id: string, status: string) => ({ book_id, status, book: book(book_id) }) as never
  it('pendientes: solo los de tu lista', () => {
    expect(roulettePool('pending', [], [entry('a', 'want_to_read'), entry('b', 'read')]).map((b) => b.id)).toEqual(['a'])
  })
  it('catálogo: excluye leídos y en curso', () => {
    const cat = [book('a'), book('b'), book('c')]
    expect(roulettePool('catalog', cat, [entry('a', 'read'), entry('b', 'reading')]).map((b) => b.id)).toEqual(['c'])
  })
  it('los intervalos van frenando', () => {
    const d = spinDelays()
    expect(d[0]).toBeLessThan(d[d.length - 1]!)
    expect([...d].sort((x, y) => x - y)).toEqual(d)
  })
})

import { opensIn } from '@/features/club/logic'
describe('opensIn', () => {
  const now = new Date('2026-12-08T12:00:00Z')
  it('describe la cuenta regresiva', () => {
    expect(opensIn('2026-12-08T13:00:00Z', now)).toBe('mañana')
    expect(opensIn('2026-12-20T12:00:00Z', now)).toBe('en 12 días')
    expect(opensIn('2026-12-01T12:00:00Z', now)).toBe('hoy')
  })
})
