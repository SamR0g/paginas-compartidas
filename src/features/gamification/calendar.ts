export interface CalendarCell {
  date: string // AAAA-MM-DD
  day: number
  inMonth: boolean
}

const pad = (n: number) => String(n).padStart(2, '0')
export const isoDate = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`

/** Semanas (domingo a sábado) que cubren el mes `month` (1-12), con los días de relleno de meses vecinos. */
export function monthGrid(year: number, month: number): CalendarCell[][] {
  const first = new Date(Date.UTC(year, month - 1, 1))
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const lead = first.getUTCDay()
  const total = Math.ceil((lead + daysInMonth) / 7) * 7
  const cells: CalendarCell[] = []
  for (let i = 0; i < total; i++) {
    const d = new Date(Date.UTC(year, month - 1, 1 - lead + i))
    cells.push({
      date: isoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()),
      day: d.getUTCDate(),
      inMonth: d.getUTCMonth() === month - 1,
    })
  }
  const weeks: CalendarCell[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const d = new Date(Date.UTC(year, month - 1 + delta, 1))
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 }
}

export interface DayBook {
  id: string
  title: string
  cover_url: string | null
  lastPage: number
}

export interface LogRow {
  day: string // AAAA-MM-DD en la zona del club
  page: number
  logged_at: string
  book: { id: string; title: string; cover_url: string | null } | null
}

/** Agrupa los registros de avance por día; por libro conserva la última página registrada ese día. */
export function groupByDay(rows: LogRow[]): Record<string, DayBook[]> {
  const out: Record<string, Map<string, DayBook & { at: string }>> = {}
  for (const r of rows) {
    if (!r.book) continue
    const books = (out[r.day] ??= new Map())
    const current = books.get(r.book.id)
    if (!current || r.logged_at > current.at) {
      books.set(r.book.id, { id: r.book.id, title: r.book.title, cover_url: r.book.cover_url, lastPage: r.page, at: r.logged_at })
    }
  }
  return Object.fromEntries(
    Object.entries(out).map(([day, map]) => [day, [...map.values()].map(({ at: _at, ...b }) => b)]),
  )
}
