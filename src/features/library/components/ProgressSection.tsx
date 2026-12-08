import { useEffect, useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { useSaveProgress, useSetBookPages, useSetShareProgress } from '../hooks'
import { clampPage, progressPercent } from '../progress'
import { ProgressBar } from './ProgressBar'
import type { UserBook } from '@/types'

/** Avance de lectura: privado por defecto; el interruptor lo comparte con el club. */
export function ProgressSection({ userId, bookId, pageCount, entry }: { userId: string; bookId: string; pageCount: number | null; entry: UserBook }) {
  const online = useOnlineStatus()
  const save = useSaveProgress(userId, bookId, pageCount, entry)
  const share = useSetShareProgress(userId, bookId)
  const setPages = useSetBookPages(bookId)
  const [totalValue, setTotalValue] = useState('')
  const [value, setValue] = useState(String(entry.current_page ?? 0))
  useEffect(() => setValue(String(entry.current_page ?? 0)), [entry.current_page])

  const parsed = clampPage(Number.parseInt(value, 10), pageCount)
  const percent = progressPercent(entry.current_page, pageCount)
  const dirty = parsed !== (entry.current_page ?? 0)

  return (
    <div className="space-y-4 border-t border-line pt-5">
      <h3 className="text-lg">Mi avance</h3>
      {!pageCount && (
        <form
          className="flex items-end gap-3 rounded-xl bg-bronze-soft p-3.5"
          onSubmit={(e) => {
            e.preventDefault()
            const total = Number.parseInt(totalValue, 10)
            if (total >= 1 && total <= 20000) setPages.mutate(total)
          }}
        >
          <div className="w-44">
            <TextField
              label="Páginas del libro"
              inputMode="numeric"
              value={totalValue}
              onChange={(e) => setTotalValue(e.target.value.replace(/\D/g, ''))}
              hint="Para ver tu porcentaje"
            />
          </div>
          <Button type="submit" size="sm" loading={setPages.isPending} disabled={!totalValue || !online}>
            Guardar
          </Button>
        </form>
      )}
      {percent !== null && (
        <div className="space-y-1.5">
          <ProgressBar percent={percent} label="Avance de lectura" />
          <p className="text-sm text-ink-soft">
            Página {entry.current_page ?? 0} de {pageCount} · {percent}%
          </p>
        </div>
      )}
      <form
        className="flex items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate(parsed)
        }}
      >
        <div className="w-40">
          <TextField
            label="Página actual"
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
            hint={pageCount ? `de ${pageCount}` : undefined}
          />
        </div>
        <Button type="submit" loading={save.isPending} disabled={!dirty || value === '' || !online}>
          Guardar avance
        </Button>
      </form>

      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          role="switch"
          className="mt-1 size-5 accent-[var(--color-forest)]"
          checked={entry.share_progress}
          disabled={share.isPending || !online}
          onChange={(e) => share.mutate(e.target.checked)}
        />
        <span>
          <span className="block text-[0.95rem] font-medium">Compartir mi avance con el club</span>
          <span className="block text-sm text-ink-soft">
            {entry.share_progress
              ? 'Los demás ven tu página y tu estado en este libro (no tu calificación).'
              : 'Ahora es privado: solo tú lo ves.'}
          </span>
        </span>
      </label>
      {(save.isError || share.isError || setPages.isError) && <Alert tone="error">No se pudo guardar. Intenta de nuevo.</Alert>}
    </div>
  )
}
