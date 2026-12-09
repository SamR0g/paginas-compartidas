import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { useSaveProgress } from '../hooks'
import { clampPage } from '../progress'
import type { ShelfEntry } from '../api'

/** Registro rápido desde el inicio: una página y un botón. Guardar (aunque sea la misma página) cuenta el día para tu racha. */
export function QuickProgress({ userId, entry }: { userId: string; entry: ShelfEntry }) {
  const online = useOnlineStatus()
  const save = useSaveProgress(userId, entry.book_id, entry.book.page_count, entry)
  const [value, setValue] = useState(String(entry.current_page ?? 0))
  const [saved, setSaved] = useState(false)
  useEffect(() => setValue(String(entry.current_page ?? 0)), [entry.current_page])

  const page = clampPage(Number.parseInt(value, 10), entry.book.page_count)
  const bump = (n: number) => setValue(String(clampPage((Number.parseInt(value, 10) || 0) + n, entry.book.page_count)))

  return (
    <form
      className="flex flex-wrap items-center gap-2 border-t border-line pt-3"
      onSubmit={(e) => {
        e.preventDefault()
        setSaved(false)
        save.mutate(page, { onSuccess: () => { setSaved(true); window.setTimeout(() => setSaved(false), 2500) } })
      }}
    >
      <label className="text-sm text-ink-soft" htmlFor={`qp-${entry.book_id}`}>Voy en la página</label>
      <input
        id={`qp-${entry.book_id}`}
        inputMode="numeric"
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
        className="min-h-10 w-20 rounded-xl border border-line bg-surface px-3 text-center focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30"
      />
      {[10, 25].map((n) => (
        <button key={n} type="button" onClick={() => bump(n)} className="min-h-10 rounded-full bg-sunken px-3 text-sm font-medium hover:bg-line">+{n}</button>
      ))}
      <Button type="submit" size="sm" loading={save.isPending} disabled={!online}>
        {saved ? <><Check className="size-4" aria-hidden /> Guardado</> : 'Guardar'}
      </Button>
      {save.isError && <span role="alert" className="w-full text-sm text-danger">No se pudo guardar. Intenta de nuevo.</span>}
    </form>
  )
}
