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

interface OpenLibraryDoc {
  key?: string
  title?: string
  author_name?: string[]
  first_publish_year?: number
  cover_i?: number
  isbn?: string[]
  number_of_pages_median?: number
  language?: string[]
}

const ISBN_PATTERN = /^([0-9]{9}[0-9Xx]|[0-9]{13})$/

/** Convierte un resultado de Open Library (respaldo cuando Google Books falla). */
export function normalizeOpenLibraryDoc(doc: OpenLibraryDoc): BookDraft | null {
  const title = doc.title?.trim()
  const olid = doc.key?.split('/').pop()
  if (!title || !olid) return null
  const isbns = (doc.isbn ?? []).filter((i) => ISBN_PATTERN.test(i))
  const year = doc.first_publish_year
  const pages = doc.number_of_pages_median
  return {
    title: title.slice(0, 300),
    authors: (doc.author_name ?? []).slice(0, 10),
    description: null,
    cover_url: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
    page_count: pages && pages > 0 && pages <= 20000 ? pages : null,
    published_year: year && year >= 1000 && year <= 2100 ? year : null,
    language: doc.language?.[0] ?? null,
    isbn: isbns.find((i) => i.length === 13) ?? isbns[0] ?? null,
    // Prefijo "ol:" para no chocar con ids de Google Books en el índice único.
    google_books_id: `ol:${olid}`.slice(0, 40),
  }
}

async function searchGoogle(q: string, signal?: AbortSignal): Promise<BookDraft[]> {
  const url = new URL('https://www.googleapis.com/books/v1/volumes')
  url.searchParams.set('q', q)
  url.searchParams.set('maxResults', '12')
  url.searchParams.set('printType', 'books')
  // Opcional: con clave propia la cuota es del proyecto y no de la IP compartida.
  const key = import.meta.env.VITE_GOOGLE_BOOKS_API_KEY as string | undefined
  if (key) url.searchParams.set('key', key)
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Google Books respondió ${res.status}`)
  const body = (await res.json()) as { items?: GoogleVolume[] }
  return (body.items ?? []).map(normalizeVolume).filter((b): b is BookDraft => b !== null)
}

async function searchOpenLibrary(q: string, signal?: AbortSignal): Promise<BookDraft[]> {
  const url = new URL('https://openlibrary.org/search.json')
  url.searchParams.set('q', q)
  url.searchParams.set('limit', '12')
  url.searchParams.set('fields', 'key,title,author_name,first_publish_year,cover_i,isbn,number_of_pages_median,language')
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Open Library respondió ${res.status}`)
  const body = (await res.json()) as { docs?: OpenLibraryDoc[] }
  return (body.docs ?? []).map(normalizeOpenLibraryDoc).filter((b): b is BookDraft => b !== null)
}

/**
 * Busca en Google Books y, si falla (cuota agotada, sin respuesta) o no encuentra nada,
 * en Open Library. Solo lanza error si ambos fallan.
 */
export async function searchBooks(query: string, signal?: AbortSignal): Promise<BookDraft[]> {
  const q = query.trim()
  if (q.length < 3) return []
  let googleFailed = false
  try {
    const results = await searchGoogle(q, signal)
    if (results.length > 0) return results
  } catch (error) {
    if (signal?.aborted) throw error
    googleFailed = true
  }
  try {
    return await searchOpenLibrary(q, signal)
  } catch (error) {
    if (googleFailed || signal?.aborted) throw error
    return []
  }
}

/**
 * Open Library no incluye la descripción en la búsqueda; está en la ficha de la obra.
 * Es un extra: si falla, el libro se agrega sin descripción.
 */
export async function fetchOpenLibraryDescription(googleBooksId: string, signal?: AbortSignal): Promise<string | null> {
  if (!googleBooksId.startsWith('ol:')) return null
  const olid = googleBooksId.slice(3)
  if (!/^OL[0-9]+W$/.test(olid)) return null
  try {
    const res = await fetch(`https://openlibrary.org/works/${olid}.json`, { signal })
    if (!res.ok) return null
    const body = (await res.json()) as { description?: string | { value?: string } }
    const raw = typeof body.description === 'string' ? body.description : body.description?.value
    const text = raw?.split(/\r?\n-{3,}/)[0]?.trim()
    return text ? text.slice(0, 4000) : null
  } catch {
    return null
  }
}
