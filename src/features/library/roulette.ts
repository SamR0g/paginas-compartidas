import type { Book } from '@/types'
import type { ShelfEntry } from './api'

export type RouletteSource = 'pending' | 'catalog'

/** Libros que pueden salir en la ruleta: tus pendientes, o el catálogo sin lo que ya leíste o estás leyendo. */
export function roulettePool(source: RouletteSource, catalog: Book[], shelf: ShelfEntry[]): Book[] {
  if (source === 'pending') return shelf.filter((e) => e.status === 'want_to_read').map((e) => e.book as Book)
  const taken = new Set(shelf.filter((e) => e.status === 'read' || e.status === 'reading').map((e) => e.book_id))
  return catalog.filter((b) => !taken.has(b.id))
}

/** Tiempos (ms) entre cambios de portada: empieza rápido y frena hasta detenerse. */
export function spinDelays(steps = 22, start = 60, end = 380): number[] {
  return Array.from({ length: steps }, (_, i) => Math.round(start + ((end - start) * i ** 2) / (steps - 1) ** 2))
}
