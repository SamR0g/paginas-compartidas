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
