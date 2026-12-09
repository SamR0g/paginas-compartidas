import { ChevronLeft, ChevronRight } from 'lucide-react'

/** Selector de año; no deja ir al futuro. */
export function YearPicker({ year, current, onChange }: { year: number; current: number; onChange: (y: number) => void }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-sunken p-1">
      <button type="button" aria-label="Año anterior" onClick={() => onChange(year - 1)} className="grid size-9 place-items-center rounded-full hover:bg-surface">
        <ChevronLeft className="size-4" aria-hidden />
      </button>
      <span className="min-w-14 text-center font-serif text-lg tabular-nums">{year}</span>
      <button
        type="button"
        aria-label="Año siguiente"
        disabled={year >= current}
        onClick={() => onChange(year + 1)}
        className="grid size-9 place-items-center rounded-full hover:bg-surface disabled:opacity-30"
      >
        <ChevronRight className="size-4" aria-hidden />
      </button>
    </div>
  )
}
