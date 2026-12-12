import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { BookDraft } from './google'
import { searchBooks } from './google'
import { addBookToCatalog, fetchBook, fetchCatalog, fetchMyEntry, fetchMyShelf, removeEntry, saveEntry, saveProgress, setShareProgress, fetchClubProgress, deleteBook, updateBook, setBookPages, type BookEdit, type EntryPatch } from './api'
import type { Book, UserBook } from '@/types'

export const libraryKeys = {
  catalog: (search: string) => ['catalog', search] as const,
  book: (id: string) => ['book', id] as const,
  shelf: (userId: string) => ['shelf', userId] as const,
  entry: (userId: string, bookId: string) => ['entry', userId, bookId] as const,
  club: (bookId: string) => ['club-progress', bookId] as const,
  google: (q: string) => ['google-books', q] as const,
}

export const useCatalog = (search: string) =>
  useQuery({ queryKey: libraryKeys.catalog(search), queryFn: () => fetchCatalog(search), staleTime: 30_000 })

export const useBook = (id: string | undefined) =>
  useQuery({ queryKey: libraryKeys.book(id ?? ''), queryFn: () => fetchBook(id as string), enabled: Boolean(id) })

export const useMyShelf = (userId: string) =>
  useQuery({ queryKey: libraryKeys.shelf(userId), queryFn: () => fetchMyShelf(userId) })

export const useMyEntry = (userId: string, bookId: string | undefined) =>
  useQuery({
    queryKey: libraryKeys.entry(userId, bookId ?? ''),
    queryFn: () => fetchMyEntry(userId, bookId as string),
    enabled: Boolean(bookId),
  })

export const useGoogleSearch = (query: string) =>
  useQuery({
    queryKey: libraryKeys.google(query.trim().toLowerCase()),
    queryFn: ({ signal }) => searchBooks(query, signal),
    enabled: query.trim().length >= 3,
    staleTime: 5 * 60_000,
    retry: 1,
  })

export function useAddBook(userId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (args: { draft: BookDraft; cover?: File | null }) => addBookToCatalog(args.draft, userId, args.cover),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['catalog'] }),
  })
}

export function useSaveEntry(userId: string, bookId: string, current: UserBook | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: EntryPatch) => saveEntry(userId, bookId, patch, current),
    onSuccess: (entry) => {
      qc.setQueryData(libraryKeys.entry(userId, bookId), entry)
      void qc.invalidateQueries({ queryKey: libraryKeys.club(bookId) })
      return qc.invalidateQueries({ queryKey: libraryKeys.shelf(userId) })
    },
  })
}

export function useRemoveEntry(userId: string, bookId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => removeEntry(userId, bookId),
    onSuccess: () => {
      qc.setQueryData(libraryKeys.entry(userId, bookId), null)
      void qc.invalidateQueries({ queryKey: libraryKeys.club(bookId) })
      return qc.invalidateQueries({ queryKey: libraryKeys.shelf(userId) })
    },
  })
}

export const useClubProgress = (bookId: string) =>
  useQuery({ queryKey: libraryKeys.club(bookId), queryFn: () => fetchClubProgress(bookId), staleTime: 30_000 })

function useEntryUpdate(userId: string, bookId: string) {
  const qc = useQueryClient()
  return (entry: UserBook) => {
    qc.setQueryData(libraryKeys.entry(userId, bookId), entry)
    void qc.invalidateQueries({ queryKey: libraryKeys.shelf(userId) })
    void qc.invalidateQueries({ queryKey: libraryKeys.club(bookId) })
  }
}

export function useSaveProgress(userId: string, bookId: string, pageCount: number | null, current: UserBook) {
  const update = useEntryUpdate(userId, bookId)
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (page: number) => saveProgress(userId, bookId, page, pageCount, current),
    onSuccess: (entry) => {
      void qc.invalidateQueries({ queryKey: ['progress-days'] })
      void qc.invalidateQueries({ queryKey: ['month-logs'] })
      return update(entry)
    },
  })
}

export function useSetShareProgress(userId: string, bookId: string) {
  const update = useEntryUpdate(userId, bookId)
  return useMutation({ mutationFn: (share: boolean) => setShareProgress(userId, bookId, share), onSuccess: update })
}

export function useDeleteBook() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (book: Pick<Book, 'id' | 'cover_url'>) => deleteBook(book),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['catalog'] })
      void qc.invalidateQueries({ queryKey: ['shelf'] })
    },
  })
}

function useRefreshBook(bookId: string) {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: libraryKeys.book(bookId) })
    void qc.invalidateQueries({ queryKey: ['catalog'] })
    void qc.invalidateQueries({ queryKey: ['shelf'] })
  }
}

export function useUpdateBook(bookId: string) {
  const refresh = useRefreshBook(bookId)
  return useMutation({ mutationFn: (v: { edit: BookEdit; cover?: { file: File; userId: string } | null }) => updateBook(bookId, v.edit, v.cover), onSuccess: refresh })
}

export function useSetBookPages(bookId: string) {
  const refresh = useRefreshBook(bookId)
  return useMutation({ mutationFn: (pages: number) => setBookPages(bookId, pages), onSuccess: refresh })
}
