import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }))

import { datesForStatus, escapeLike } from '@/features/library/api'
import { fetchOpenLibraryDescription, normalizeOpenLibraryDoc, normalizeVolume } from '@/features/library/google'

describe('normalizeVolume', () => {
  it('convierte un resultado de Google Books', () => {
    const draft = normalizeVolume({
      id: 'abc123',
      volumeInfo: {
        title: 'Pedro Páramo',
        authors: ['Juan Rulfo'],
        pageCount: 128,
        publishedDate: '1955-03-01',
        language: 'es',
        imageLinks: { thumbnail: 'http://books.google.com/x.jpg?id=1&edge=curl' },
        industryIdentifiers: [
          { type: 'ISBN_10', identifier: '8437604575' },
          { type: 'ISBN_13', identifier: '9788437604572' },
        ],
      },
    })
    expect(draft).toMatchObject({
      title: 'Pedro Páramo',
      authors: ['Juan Rulfo'],
      page_count: 128,
      published_year: 1955,
      isbn: '9788437604572',
      google_books_id: 'abc123',
    })
    expect(draft?.cover_url).toBe('https://books.google.com/x.jpg?id=1')
  })

  it('descarta resultados sin título y datos fuera de rango', () => {
    expect(normalizeVolume({ id: 'x', volumeInfo: {} })).toBeNull()
    const d = normalizeVolume({ id: 'y', volumeInfo: { title: 'T', pageCount: 0, publishedDate: 'sin fecha', industryIdentifiers: [{ type: 'OTHER', identifier: 'zzz' }] } })
    expect(d).toMatchObject({ page_count: null, published_year: null, isbn: null, cover_url: null })
  })
})

describe('datesForStatus', () => {
  it('marca inicio al empezar y fin al terminar', () => {
    expect(datesForStatus('reading', null, '2026-12-08')).toEqual({ started_at: '2026-12-08', finished_at: null })
    expect(datesForStatus('read', { started_at: '2026-11-01', finished_at: null }, '2026-12-08')).toEqual({
      started_at: '2026-11-01',
      finished_at: '2026-12-08',
    })
  })
  it('limpia el fin si se vuelve a leer y no pone fechas para quiero leer', () => {
    expect(datesForStatus('reading', { started_at: '2026-11-01', finished_at: '2026-12-01' }, '2026-12-08').finished_at).toBeNull()
    expect(datesForStatus('want_to_read', null, '2026-12-08')).toEqual({ started_at: null, finished_at: null })
  })
})

describe('escapeLike', () => {
  it('quita comodines y separadores de filtros', () => {
    expect(escapeLike('50% (a,b)_')).toBe('50   a b')
  })
})

describe('normalizeOpenLibraryDoc', () => {
  it('convierte un resultado de Open Library', () => {
    expect(
      normalizeOpenLibraryDoc({
        key: '/works/OL45883W',
        title: 'El resplandor',
        author_name: ['Stephen King'],
        first_publish_year: 1977,
        cover_i: 123,
        isbn: ['bad', '8401337453', '9788401337451'],
        number_of_pages_median: 480,
        language: ['spa'],
      }),
    ).toMatchObject({
      title: 'El resplandor',
      google_books_id: 'ol:OL45883W',
      isbn: '9788401337451',
      cover_url: 'https://covers.openlibrary.org/b/id/123-M.jpg',
      page_count: 480,
      published_year: 1977,
    })
  })
  it('descarta lo que no tiene título o clave', () => {
    expect(normalizeOpenLibraryDoc({ title: 'x' })).toBeNull()
    expect(normalizeOpenLibraryDoc({ key: '/works/OL1W' })).toBeNull()
  })
})

describe('fetchOpenLibraryDescription', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('lee la descripción (texto o {value}) y corta las secciones extra', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ description: { value: 'Una novela.\r\n----------\nFuentes' } }) }))
    expect(await fetchOpenLibraryDescription('ol:OL45883W')).toBe('Una novela.')
  })
  it('no consulta ids que no son de Open Library y tolera fallos', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('red'))
    vi.stubGlobal('fetch', fetchMock)
    expect(await fetchOpenLibraryDescription('abc123')).toBeNull()
    expect(await fetchOpenLibraryDescription('ol:../evil')).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(await fetchOpenLibraryDescription('ol:OL1W')).toBeNull()
  })
})
