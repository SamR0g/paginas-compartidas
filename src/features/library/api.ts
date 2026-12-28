import { supabase } from '@/integrations/supabase/client'
import type { Book, ReadingStatus, UserBook } from '@/types'
import { fetchOpenLibraryDescription, type BookDraft } from './google'
import { compressCover, imageExt, imageType } from '@/utils/image'
import { todayISO } from '@/utils/format'
import { clampPage, statusAfterProgress } from './progress'

const BOOK_COLUMNS =
  'id, title, authors, description, cover_url, page_count, published_year, language, isbn, genre, google_books_id, added_by, created_at'
const USER_BOOK_COLUMNS = 'user_id, book_id, status, rating, started_at, finished_at, current_page, share_progress, created_at'

/** Quita comodines de LIKE para que lo que escribe la persona se busque literal. */
export function escapeLike(term: string): string {
  return term.replace(/[\\%_,()]/g, ' ').trim()
}

export async function fetchCatalog(search: string): Promise<Book[]> {
  let query = supabase.from('books').select(BOOK_COLUMNS).order('created_at', { ascending: false }).limit(60)
  const term = escapeLike(search)
  if (term) query = query.ilike('title', `%${term}%`)
  const { data, error } = await query
  if (error) throw error
  return data as unknown as Book[]
}

export async function fetchBook(id: string): Promise<Book | null> {
  const { data, error } = await supabase.from('books').select(BOOK_COLUMNS).eq('id', id).maybeSingle()
  if (error) throw error
  return data as unknown as Book | null
}

/**
 * Agrega un libro al catálogo. Si ya existe (mismo ISBN o mismo id de Google) devuelve el existente
 * en lugar de duplicarlo.
 */
export async function addBookToCatalog(
  draft: BookDraft,
  userId: string,
  coverFile?: File | null,
): Promise<{ book: Book; existed: boolean }> {
  for (const [column, value] of [
    ['google_books_id', draft.google_books_id],
    ['isbn', draft.isbn],
  ] as const) {
    if (!value) continue
    const { data, error } = await supabase.from('books').select(BOOK_COLUMNS).eq(column, value).maybeSingle()
    if (error) throw error
    if (data) return { book: data as unknown as Book, existed: true }
  }

  let toInsert = draft
  if (!toInsert.description && toInsert.google_books_id) {
    const description = await fetchOpenLibraryDescription(toInsert.google_books_id)
    if (description) toInsert = { ...toInsert, description }
  }

  // Portada propia: se sube antes de insertar y se borra si el libro no llega a guardarse.
  let uploadedPath: string | null = null
  if (coverFile) {
    const blob = await compressCover(coverFile)
    uploadedPath = `${userId}/${crypto.randomUUID()}.${imageExt(blob)}`
    const { error: uploadError } = await supabase.storage
      .from('book-covers')
      .upload(uploadedPath, blob, { contentType: imageType(blob), upsert: false })
    if (uploadError) throw uploadError
    toInsert = { ...toInsert, cover_url: supabase.storage.from('book-covers').getPublicUrl(uploadedPath).data.publicUrl }
  }

  const cleanup = async () => {
    if (uploadedPath) await supabase.storage.from('book-covers').remove([uploadedPath])
  }

  const { data, error } = await supabase
    .from('books')
    .insert({ ...toInsert, added_by: userId })
    .select(BOOK_COLUMNS)
    .single()
  if (error) {
    await cleanup()
    // Carrera: alguien lo agregó justo ahora.
    if (error.code === '23505') {
      const existing = draft.google_books_id
        ? await supabase.from('books').select(BOOK_COLUMNS).eq('google_books_id', draft.google_books_id).maybeSingle()
        : draft.isbn
          ? await supabase.from('books').select(BOOK_COLUMNS).eq('isbn', draft.isbn).maybeSingle()
          : null
      if (existing?.data) return { book: existing.data as unknown as Book, existed: true }
    }
    throw error
  }
  return { book: data as unknown as Book, existed: false }
}

export interface ShelfEntry extends UserBook {
  book: Book
}

export async function fetchMyShelf(userId: string): Promise<ShelfEntry[]> {
  const { data, error } = await supabase
    .from('user_books')
    .select(`${USER_BOOK_COLUMNS}, book:books!book_id(${BOOK_COLUMNS})`)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
  if (error) throw error
  return (data as unknown as ShelfEntry[]).filter((row) => row.book)
}

export async function fetchMyEntry(userId: string, bookId: string): Promise<UserBook | null> {
  const { data, error } = await supabase
    .from('user_books')
    .select(USER_BOOK_COLUMNS)
    .eq('user_id', userId)
    .eq('book_id', bookId)
    .maybeSingle()
  if (error) throw error
  return data as unknown as UserBook | null
}

export interface EntryPatch {
  status: ReadingStatus
  rating?: number | null
  /** Total de páginas del libro: al marcarlo como leído se completa el avance. */
  pageCount?: number | null
}

/** Fechas automáticas: al empezar a leer se marca el inicio; al terminar, el fin. */
export function datesForStatus(status: ReadingStatus, current: Pick<UserBook, 'started_at' | 'finished_at'> | null, today: string) {
  const started_at = current?.started_at ?? (status === 'reading' || status === 'read' ? today : null)
  const finished_at = status === 'read' ? (current?.finished_at ?? today) : null
  return { started_at, finished_at }
}

export async function saveEntry(userId: string, bookId: string, patch: EntryPatch, current: UserBook | null): Promise<UserBook> {
  const today = todayISO()
  const row = {
    user_id: userId,
    book_id: bookId,
    status: patch.status,
    ...(patch.rating !== undefined ? { rating: patch.rating } : {}),
    ...(patch.status === 'read' && patch.pageCount ? { current_page: patch.pageCount } : {}),
    ...datesForStatus(patch.status, current, today),
  }
  const { data, error } = await supabase.from('user_books').upsert(row, { onConflict: 'user_id,book_id' }).select(USER_BOOK_COLUMNS).single()
  if (error) throw error
  return data as unknown as UserBook
}

export async function removeEntry(userId: string, bookId: string): Promise<void> {
  const { error } = await supabase.from('user_books').delete().eq('user_id', userId).eq('book_id', bookId)
  if (error) throw error
}

/** Guarda el avance (y lo anota en el historial). Puede cambiar el estado, ver statusAfterProgress. */
export async function saveProgress(
  userId: string,
  bookId: string,
  rawPage: number,
  pageCount: number | null,
  current: UserBook,
): Promise<UserBook> {
  const page = clampPage(rawPage, pageCount)
  const status = statusAfterProgress(current.status, page, pageCount)
  const today = todayISO()
  const { data, error } = await supabase
    .from('user_books')
    .update({ current_page: page, status, ...datesForStatus(status, current, today) })
    .eq('user_id', userId)
    .eq('book_id', bookId)
    .select(USER_BOOK_COLUMNS)
    .single()
  if (error) throw error
  // El historial es secundario: si falla no se pierde el avance ya guardado.
  await supabase.from('progress_logs').insert({ user_id: userId, book_id: bookId, page })
  return data as unknown as UserBook
}

export async function setShareProgress(userId: string, bookId: string, share: boolean): Promise<UserBook> {
  const { data, error } = await supabase
    .from('user_books')
    .update({ share_progress: share })
    .eq('user_id', userId)
    .eq('book_id', bookId)
    .select(USER_BOOK_COLUMNS)
    .single()
  if (error) throw error
  return data as unknown as UserBook
}

export interface ClubReader {
  user_id: string
  full_name: string
  username: string | null
  avatar_path: string | null
  status: ReadingStatus
  current_page: number | null
}

export async function fetchClubProgress(bookId: string): Promise<ClubReader[]> {
  const { data, error } = await supabase.rpc('club_progress', { p_book_id: bookId })
  if (error) throw error
  return (data ?? []) as ClubReader[]
}

/** Borra el libro del catálogo (solo administración, lo exige la base de datos) y limpia su portada propia. */
export async function deleteBook(book: Pick<Book, 'id' | 'cover_url'>): Promise<void> {
  const { error } = await supabase.from('books').delete().eq('id', book.id)
  if (error) throw error
  const marker = '/book-covers/'
  const index = book.cover_url?.indexOf(marker) ?? -1
  if (book.cover_url && index >= 0) {
    // Secundario: si falla solo queda un archivo huérfano.
    await supabase.storage.from('book-covers').remove([decodeURIComponent(book.cover_url.slice(index + marker.length))])
  }
}

export interface BookEdit {
  title: string
  authors: string[]
  description: string | null
  page_count: number | null
  genre: string | null
}

/** `cover`: portada nueva (solo se usa cuando el libro no tiene; la sube quien edita, en su carpeta). */
export async function updateBook(id: string, edit: BookEdit, cover?: { file: File; userId: string } | null): Promise<Book> {
  let uploadedPath: string | null = null
  const patch: Record<string, unknown> = { ...edit }
  if (cover) {
    const blob = await compressCover(cover.file)
    uploadedPath = `${cover.userId}/${crypto.randomUUID()}.${imageExt(blob)}`
    const { error: uploadError } = await supabase.storage
      .from('book-covers')
      .upload(uploadedPath, blob, { contentType: imageType(blob), upsert: false })
    if (uploadError) throw uploadError
    patch.cover_url = supabase.storage.from('book-covers').getPublicUrl(uploadedPath).data.publicUrl
  }
  const { data, error } = await supabase.from('books').update(patch).eq('id', id).select(BOOK_COLUMNS).single()
  if (error) {
    if (uploadedPath) await supabase.storage.from('book-covers').remove([uploadedPath])
    throw error
  }
  return data as unknown as Book
}

/** Completa el total de páginas de un libro que no lo tiene (cualquier integrante; nunca sobrescribe). */
export async function setBookPages(bookId: string, pages: number): Promise<void> {
  const { error } = await supabase.rpc('set_book_pages', { p_book_id: bookId, p_pages: pages })
  if (error) throw error
}
