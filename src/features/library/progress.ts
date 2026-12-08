import type { ReadingStatus } from '@/types'

/** Porcentaje 0-100 entero; null si no se conoce el total de páginas. */
export function progressPercent(page: number | null | undefined, total: number | null | undefined): number | null {
  if (!total || total <= 0 || page == null) return null
  return Math.min(100, Math.max(0, Math.round((page / total) * 100)))
}

/** Ajusta lo escrito a un número de página válido (0..total si se conoce). */
export function clampPage(raw: number, total: number | null | undefined): number {
  const n = Number.isFinite(raw) ? Math.floor(raw) : 0
  const max = total && total > 0 ? total : 20000
  return Math.min(max, Math.max(0, n))
}

/**
 * Estado resultante al guardar un avance: avanzar mueve "quiero leer"/"abandonado" a "leyendo",
 * y llegar a la última página lo marca como "leído".
 */
export function statusAfterProgress(current: ReadingStatus, page: number, total: number | null | undefined): ReadingStatus {
  if (total && page >= total) return 'read'
  if (page > 0 && (current === 'want_to_read' || current === 'abandoned')) return 'reading'
  return current
}
