import { Star } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Alert'
import { ProgressSection } from './ProgressSection'
import { useMyEntry, useRemoveEntry, useSaveEntry } from '../hooks'
import { STATUS_LABELS, type ReadingStatus } from '@/types'
import { cn } from '@/utils/cn'

const ORDER: ReadingStatus[] = ['want_to_read', 'reading', 'read', 'abandoned']

/** Estado de lectura y calificación de un libro en la biblioteca personal (privada). */
export function StatusPicker({ userId, bookId, pageCount }: { userId: string; bookId: string; pageCount: number | null }) {
  const entryQuery = useMyEntry(userId, bookId)
  const entry = entryQuery.data ?? null
  const save = useSaveEntry(userId, bookId, entry)
  const remove = useRemoveEntry(userId, bookId)
  const error = save.error ?? remove.error ?? entryQuery.error

  return (
    <section aria-labelledby="mi-lectura" className="space-y-4">
      <h2 id="mi-lectura" className="text-xl">
        Mi lectura
      </h2>
      <div role="group" aria-label="Estado de lectura" className="flex flex-wrap gap-2">
        {ORDER.map((status) => (
          <Button
            key={status}
            size="sm"
            variant={entry?.status === status ? 'primary' : 'secondary'}
            aria-pressed={entry?.status === status}
            disabled={save.isPending || entryQuery.isLoading}
            onClick={() => save.mutate({ status, pageCount })}
          >
            {STATUS_LABELS[status]}
          </Button>
        ))}
      </div>

      {entry && (
        <div className="space-y-3">
          <div role="radiogroup" aria-label="Calificación" className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={entry.rating === n}
                aria-label={`${n} de 5`}
                disabled={save.isPending}
                onClick={() => save.mutate({ status: entry.status, rating: entry.rating === n ? null : n })}
                className="grid size-9 place-items-center rounded-full transition hover:bg-sunken"
              >
                <Star className={cn('size-5', (entry.rating ?? 0) >= n ? 'fill-bronze text-bronze' : 'text-line')} aria-hidden />
              </button>
            ))}
          </div>
          <p className="text-sm text-ink-soft">Tu calificación y tus fechas son privadas.</p>
          <Button variant="ghost" size="sm" loading={remove.isPending} onClick={() => remove.mutate()}>
            Quitar de mi biblioteca
          </Button>
        </div>
      )}
      {entry && (entry.status === 'reading' || (entry.current_page ?? 0) > 0) && (
        <ProgressSection userId={userId} bookId={bookId} pageCount={pageCount} entry={entry} />
      )}
      {error && <Alert tone="error">No se pudo guardar. Intenta de nuevo.</Alert>}
    </section>
  )
}
