import type { Meeting, Poll } from '@/types'

export type PollState = 'upcoming' | 'open' | 'closed'

export function pollState(poll: Pick<Poll, 'starts_at' | 'closes_at'>, now: Date = new Date()): PollState {
  const t = now.getTime()
  if (t < new Date(poll.starts_at).getTime()) return 'upcoming'
  return t < new Date(poll.closes_at).getTime() ? 'open' : 'closed'
}

/** Porcentaje entero de cada opción; 0 si aún no hay votos. */
export function votePercent(votes: number, total: number): number {
  return total > 0 ? Math.round((votes / total) * 100) : 0
}

/** Próximas (no canceladas, de la más cercana a la más lejana) e historial (más reciente primero). */
export function splitMeetings<T extends Pick<Meeting, 'starts_at' | 'cancelled_at'>>(meetings: T[], now: Date = new Date()) {
  const t = now.getTime()
  const upcoming = meetings
    .filter((m) => new Date(m.starts_at).getTime() >= t - 3 * 3_600_000 && !m.cancelled_at)
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
  const past = meetings
    .filter((m) => !upcoming.includes(m))
    .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime())
  return { upcoming, past }
}

/** Valor de <input type="datetime-local"> (hora del club, sin zona) → ISO UTC. */
export function localInputToISO(value: string, offsetMinutes = -6 * 60): string {
  // México (CDMX) no usa horario de verano desde 2022: UTC-6 fijo.
  const [date, time] = value.split('T')
  const [y, mo, d] = (date ?? '').split('-').map(Number)
  const [h, mi] = (time ?? '0:0').split(':').map(Number)
  return new Date(Date.UTC(y!, (mo ?? 1) - 1, d ?? 1, h ?? 0, mi ?? 0) - offsetMinutes * 60_000).toISOString()
}

/** Día (AAAA-MM-DD) en hora del club (UTC-6) de un instante ISO. */
export function clubDay(iso: string, offsetMinutes = -6 * 60): string {
  return new Date(new Date(iso).getTime() + offsetMinutes * 60_000).toISOString().slice(0, 10)
}

/** Texto de cuenta regresiva: "mañana", "en 12 días", "hoy". */
export function opensIn(openAt: string, now: Date = new Date()): string {
  const days = Math.ceil((new Date(openAt).getTime() - now.getTime()) / 86_400_000)
  if (days <= 0) return 'hoy'
  if (days === 1) return 'mañana'
  return `en ${days} días`
}

/** ISO UTC → valor de <input type="datetime-local"> en hora del club. */
export function isoToLocalInput(iso: string, offsetMinutes = -6 * 60): string {
  return new Date(new Date(iso).getTime() + offsetMinutes * 60_000).toISOString().slice(0, 16)
}
