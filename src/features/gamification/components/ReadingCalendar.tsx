import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Spinner } from '@/components/ui/Spinner'
import { BookCover } from '@/features/library/components/BookCover'
import { groupByDay, monthGrid, shiftMonth } from '../calendar'
import { useMonthLogs } from '../hooks'
import { cn } from '@/utils/cn'
import { formatDateOnly, todayISO } from '@/utils/format'
import type { Stamp } from '../api'

const WEEKDAYS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']
const monthName = (y: number, m: number) =>
  new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)))

/** Calendario de lectura: cada día con avance muestra la portada del libro; los días de término llevan sello. */
export function ReadingCalendar({ userId, stamps, streak }: { userId: string; stamps: Stamp[]; streak: number }) {
  const today = todayISO()
  const [view, setView] = useState({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) })
  const [selected, setSelected] = useState<string | null>(null)
  const logs = useMonthLogs(userId, view.year, view.month)
  const byDay = useMemo(() => groupByDay(logs.data ?? []), [logs.data])
  const finished = useMemo(() => {
    const map: Record<string, Stamp['book'][]> = {}
    for (const s of stamps) if (s.finished_at) (map[s.finished_at] ??= []).push(s.book)
    return map
  }, [stamps])
  const weeks = monthGrid(view.year, view.month)
  const isCurrent = view.year === Number(today.slice(0, 4)) && view.month === Number(today.slice(5, 7))
  const activeDays = Object.keys(byDay).length
  const detailRead = selected ? byDay[selected] ?? [] : []
  const detailDone = selected ? finished[selected] ?? [] : []

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm">
          <Flame className="size-5 text-bronze" aria-hidden />
          <span>
            Racha actual: <strong className="font-medium">{streak} {streak === 1 ? 'día' : 'días'}</strong>
          </span>
        </p>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Mes anterior" onClick={() => setView((v) => shiftMonth(v.year, v.month, -1))} className="grid size-10 place-items-center rounded-full hover:bg-sunken">
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <p aria-live="polite" className="min-w-36 text-center font-serif text-lg capitalize">{monthName(view.year, view.month)}</p>
          <button type="button" aria-label="Mes siguiente" onClick={() => setView((v) => shiftMonth(v.year, v.month, 1))} className="grid size-10 place-items-center rounded-full hover:bg-sunken">
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-ink-soft">
        {WEEKDAYS.map((d, i) => <span key={i}>{d}</span>)}
      </div>
      <div className={cn('grid grid-cols-7 gap-1', logs.isLoading && 'opacity-60')}>
        {weeks.flat().map((cell) => {
          const books = byDay[cell.date] ?? []
          const done = finished[cell.date] ?? []
          const active = books.length > 0 || done.length > 0
          const cover = (done[0] ?? books[0]) as { title: string; cover_url: string | null } | undefined
          const label = `${formatDateOnly(cell.date)}${active ? `: ${[...new Set([...books.map((b) => b.title), ...done.map((b) => b.title)])].join(', ')}` : ''}`
          return (
            <button
              key={cell.date}
              type="button"
              disabled={!cell.inMonth}
              aria-label={label}
              aria-pressed={selected === cell.date}
              onClick={() => setSelected(selected === cell.date ? null : cell.date)}
              className={cn(
                'relative flex aspect-square flex-col items-center justify-start gap-0.5 overflow-hidden rounded-lg border p-1 text-xs transition',
                !cell.inMonth && 'invisible',
                active ? 'border-forest/40 bg-forest-soft' : 'border-line bg-surface',
                cell.date === today && 'ring-2 ring-bronze',
                selected === cell.date && 'border-forest',
              )}
            >
              <span className={cn('leading-none', active ? 'font-semibold text-forest' : 'text-ink-soft')}>{cell.day}</span>
              {cover && (
                cover.cover_url ? (
                  <img src={cover.cover_url} alt="" loading="lazy" referrerPolicy="no-referrer" className="min-h-0 w-full flex-1 rounded-[3px] object-cover" />
                ) : (
                  <span aria-hidden className="mt-0.5 size-2 rounded-full bg-forest" />
                )
              )}
              {done.length > 0 && <span aria-hidden className="absolute right-0.5 top-0.5 size-2 rounded-full bg-bronze ring-1 ring-surface" />}
              {books.length > 1 && <span aria-hidden className="absolute bottom-0.5 right-0.5 rounded bg-forest px-1 text-[0.6rem] leading-4 text-forest-ink">+{books.length - 1}</span>}
            </button>
          )
        })}
      </div>

      <p className="text-xs text-ink-soft">
        {logs.isLoading ? <Spinner className="inline size-3" /> : activeDays === 0 ? 'Sin avances registrados este mes.' : `${activeDays} ${activeDays === 1 ? 'día' : 'días'} con lectura este mes.`}
        {' '}<span aria-hidden className="ml-2 inline-block size-2 rounded-full bg-bronze align-middle" /> día en que terminaste un libro
        {!isCurrent && (
          <button type="button" className="ml-3 text-forest underline underline-offset-4" onClick={() => setView({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) })}>
            Ir a hoy
          </button>
        )}
      </p>

      {selected && (
        <div className="space-y-3 rounded-card border border-line bg-surface p-4">
          <p className="font-medium">{formatDateOnly(selected)}</p>
          {detailRead.length === 0 && detailDone.length === 0 && <p className="text-sm text-ink-soft">No registraste lectura este día.</p>}
          {detailDone.map((b) => (
            <Link key={`done-${b.id}`} to={`/libros/${b.id}`} className="flex items-center gap-3">
              <BookCover title={b.title} url={b.cover_url} className="w-10 shrink-0" />
              <span className="text-sm"><strong className="font-medium">Terminaste</strong> «{b.title}»</span>
            </Link>
          ))}
          {detailRead.map((b) => (
            <Link key={`read-${b.id}`} to={`/libros/${b.id}`} className="flex items-center gap-3">
              <BookCover title={b.title} url={b.cover_url} className="w-10 shrink-0" />
              <span className="text-sm">Leíste «{b.title}» · hasta la página {b.lastPage}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
