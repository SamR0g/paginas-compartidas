import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { monthGrid, shiftMonth } from '@/features/gamification/calendar'
import { clubDay } from '../logic'
import { cn } from '@/utils/cn'
import { todayISO } from '@/utils/format'
import type { Meeting } from '@/types'

const WEEKDAYS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']
const monthName = (y: number, m: number) =>
  new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)))

/** Calendario mensual de reuniones. Al tocar un día se avisa a la página para listar sus reuniones. */
export function MeetingsCalendar({ meetings, selected, onSelect }: { meetings: Meeting[]; selected: string | null; onSelect: (day: string | null) => void }) {
  const today = todayISO()
  const [view, setView] = useState({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) })
  const byDay = useMemo(() => {
    const map: Record<string, Meeting[]> = {}
    for (const m of meetings) (map[clubDay(m.starts_at)] ??= []).push(m)
    return map
  }, [meetings])
  const weeks = monthGrid(view.year, view.month)
  const go = (d: number) => {
    setView((v) => shiftMonth(v.year, v.month, d))
    onSelect(null)
  }

  return (
    <div className="rounded-card border border-line bg-surface p-4 shadow-soft">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="Mes anterior" onClick={() => go(-1)} className="grid size-10 place-items-center rounded-full hover:bg-sunken">
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <p className="font-serif text-xl capitalize">{monthName(view.year, view.month)}</p>
        <button type="button" aria-label="Mes siguiente" onClick={() => go(1)} className="grid size-10 place-items-center rounded-full hover:bg-sunken">
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-ink-soft">
        {WEEKDAYS.map((d, i) => <span key={i} className="py-1">{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {weeks.flat().map((c) => {
          const list = byDay[c.date] ?? []
          const live = list.filter((m) => !m.cancelled_at)
          return (
            <button
              key={c.date}
              type="button"
              disabled={list.length === 0}
              aria-label={`${c.date}${list.length ? `: ${list.length} reunión(es)` : ''}`}
              aria-pressed={selected === c.date}
              onClick={() => onSelect(selected === c.date ? null : c.date)}
              className={cn(
                'relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm transition',
                !c.inMonth && 'opacity-30',
                c.date === today && 'ring-1 ring-bronze',
                list.length > 0 ? (selected === c.date ? 'bg-forest text-forest-ink' : 'bg-forest-soft font-medium hover:bg-forest-soft/70') : 'cursor-default',
              )}
            >
              {c.day}
              {list.length > 0 && (
                <span className={cn('absolute bottom-1 size-1.5 rounded-full', live.length === 0 ? 'bg-danger' : selected === c.date ? 'bg-forest-ink' : 'bg-bronze')} />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
