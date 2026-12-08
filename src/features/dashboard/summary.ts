import type { ShelfEntry } from '@/features/library/api'

export interface ReadingSummary {
  reading: ShelfEntry[]
  finishedThisYear: number
  wantToRead: number
}

/** Resumen de lectura personal para el inicio. `year` es el año actual del club (AAAA). */
export function summarizeShelf(shelf: ShelfEntry[], year: string): ReadingSummary {
  return {
    reading: shelf.filter((e) => e.status === 'reading'),
    finishedThisYear: shelf.filter((e) => e.status === 'read' && e.finished_at?.startsWith(year)).length,
    wantToRead: shelf.filter((e) => e.status === 'want_to_read').length,
  }
}
