import { useState } from 'react'
import { cn } from '@/utils/cn'

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const MONTHS_LONG = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** Columnas por mes. Toca (o enfoca) una columna para ver su valor exacto. */
export function MonthlyChart({ values, unit }: { values: number[]; unit: string }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(1, ...values)
  const shown = active ?? values.reduce((best, v, i) => (v > (values[best] ?? 0) ? i : best), 0)
  const total = values.reduce((a, b) => a + b, 0)
  return (
    <div>
      <p className="mb-3 text-sm text-ink-soft" aria-live="polite">
        {total === 0 ? 'Aún no hay datos este año.' : <><strong className="text-ink">{values[shown] ?? 0}</strong> {unit} en {MONTHS_LONG[shown]}</>}
      </p>
      <div className="flex h-40 items-end gap-1.5" role="list" aria-label={`${unit} por mes`}>
        {values.map((v, i) => (
          <button
            key={i}
            type="button"
            role="listitem"
            aria-label={`${MONTHS_LONG[i]}: ${v} ${unit}`}
            onClick={() => setActive(i)}
            onFocus={() => setActive(i)}
            className="group flex h-full flex-1 flex-col justify-end rounded-t-md outline-offset-2"
          >
            <span
              className={cn('block w-full rounded-t-md transition-all', i === shown && total > 0 ? 'bg-bronze' : 'bg-forest/70 group-hover:bg-forest')}
              style={{ height: `${Math.max(v > 0 ? 6 : 2, (v / max) * 100)}%`, opacity: v === 0 ? 0.25 : 1 }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5 text-center text-[10px] text-ink-soft">
        {MONTHS.map((m) => (
          <span key={m} className="flex-1">{m[0]}</span>
        ))}
      </div>
    </div>
  )
}

/** Barras horizontales con etiqueta y valor. */
export function BarList({ rows, empty = 'Sin datos todavía.' }: { rows: { name: string; count: number }[]; empty?: string }) {
  if (rows.length === 0) return <p className="text-sm text-ink-soft">{empty}</p>
  const max = Math.max(...rows.map((r) => r.count))
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="mb-1 flex justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{r.name}</span>
            <span className="shrink-0 font-medium tabular-nums">{r.count}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-sunken">
            <div className="h-full rounded-full bg-forest" style={{ width: `${(r.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
