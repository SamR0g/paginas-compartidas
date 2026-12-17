/**
 * Temporada navideña de la chimenea. Espejo de las funciones private.letters_* de la base de datos:
 * se escribe del 1 de diciembre al 6 de enero y todo se abre el 31 de diciembre a las 00:00
 * (Guadalajara, UTC−6 todo el año desde 2022). La base de datos es la que decide; esto solo pinta.
 */
const TZ = 'America/Mexico_City'

function mxParts(now: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  return { year: get('year'), month: get('month'), day: get('day') }
}

/** Año de la temporada: las fechas de enero pertenecen al diciembre anterior. */
export function seasonYear(now: Date = new Date()): number {
  const { year, month } = mxParts(now)
  return month === 1 ? year - 1 : year
}

/** 31 de diciembre 00:00 en Guadalajara = 06:00 UTC. */
export function openDateFor(season: number): Date {
  return new Date(Date.UTC(season, 11, 31, 6, 0, 0))
}

/** ¿Se pueden mandar cartas hoy? (1 dic – 6 ene). */
export function isWritingSeason(now: Date = new Date()): boolean {
  const { month, day } = mxParts(now)
  return month === 12 || (month === 1 && day <= 6)
}

export interface Countdown {
  days: number
  hours: number
  minutes: number
  seconds: number
  done: boolean
}

export function countdownTo(target: Date, now: Date = new Date()): Countdown {
  const ms = Math.max(0, target.getTime() - now.getTime())
  const total = Math.floor(ms / 1000)
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    done: ms === 0,
  }
}

/** "en 14 días", "mañana", "en 5 horas", "hoy". */
export function opensInLabel(target: Date, now: Date = new Date()): string {
  const c = countdownTo(target, now)
  if (c.done) return 'ya'
  if (c.days >= 2) return `en ${c.days} días`
  if (c.days === 1) return 'mañana'
  if (c.hours >= 1) return `en ${c.hours} ${c.hours === 1 ? 'hora' : 'horas'}`
  return `en ${Math.max(1, c.minutes)} min`
}

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
