import type { Book } from '@/types'

/** Libro tal como lo devuelve la búsqueda, listo para guardarse en el catálogo. */
export type BookDraft = Pick<
  Book,
  'title' | 'authors' | 'description' | 'cover_url' | 'page_count' | 'published_year' | 'language' | 'isbn' | 'google_books_id'
>

interface VolumeInfo {
  title?: string
  subtitle?: string
  authors?: string[]
  description?: string
  pageCount?: number
  publishedDate?: string
  language?: string
  imageLinks?: { thumbnail?: string; smallThumbnail?: string }
  industryIdentifiers?: { type: string; identifier: string }[]
}

export interface GoogleVolume {
  id: string
  volumeInfo?: VolumeInfo
}

/** Convierte un resultado de Google Books al formato del catálogo; devuelve null si no sirve (sin título). */
export function normalizeVolume(volume: GoogleVolume): BookDraft | null {
  const info = volume.volumeInfo
  const title = info?.title?.trim()
  if (!info || !title) return null

  const isbns = info.industryIdentifiers ?? []
  const isbn = (isbns.find((i) => i.type === 'ISBN_13') ?? isbns.find((i) => i.type === 'ISBN_10'))?.identifier ?? null
  const year = Number.parseInt(info.publishedDate?.slice(0, 4) ?? '', 10)
  const cover = info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail ?? null

  return {
    title: (info.subtitle ? `${title}: ${info.subtitle}` : title).slice(0, 300),
    authors: (info.authors ?? []).slice(0, 10),
    description: info.description?.slice(0, 4000) ?? null,
    // Google devuelve http:// en muchas portadas; la base de datos exige https y evita contenido mixto.
    cover_url: cover ? cover.replace(/^http:\/\//, 'https://').replace('&edge=curl', '') : null,
    page_count: info.pageCount && info.pageCount > 0 && info.pageCount <= 20000 ? info.pageCount : null,
    published_year: Number.isFinite(year) && year >= 1000 && year <= 2100 ? year : null,
    language: info.language ?? null,
    isbn: isbn && /^([0-9]{9}[0-9Xx]|[0-9]{13})$/.test(isbn) ? isbn : null,
    google_books_id: volume.id.slice(0, 40),
  }
}

export async function searchGoogleBooks(query: string, signal?: AbortSignal): Promise<BookDraft[]> {
  const q = query.trim()
  if (q.length < 3) return []
  const url = new URL('https://www.googleapis.com/books/v1/volumes')
  url.searchParams.set('q', q)
  url.searchParams.set('maxResults', '12')
  url.searchParams.set('printType', 'books')
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Google Books respondió ${res.status}`)
  const body = (await res.json()) as { items?: GoogleVolume[] }
  return (body.items ?? []).map(normalizeVolume).filter((b): b is BookDraft => b !== null)
}
