const TIME_ZONE = 'America/Mexico_City'

/** "8 de diciembre de 2026" */
export function formatLongDate(value: string | Date): string {
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeZone: TIME_ZONE }).format(new Date(value))
}

/** "8 dic 2026, 15:22" */
export function formatDateTime(value: string | Date): string {
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short', timeZone: TIME_ZONE }).format(
    new Date(value),
  )
}

/** Saludo según la hora local (0-23). */
export function greetingForHour(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Buenos días'
  if (hour >= 12 && hour < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

/** Primer nombre de un nombre completo. */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName
}

/** Iniciales para el avatar de respaldo (máximo 2). */
export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? [parts[0]?.[0], parts[parts.length - 1]?.[0]] : [parts[0]?.[0]]
  return letters.filter(Boolean).join('').toUpperCase() || '?'
}

/** "hace 5 min", "hace 3 h", "hace 2 d" y, pasada una semana, la fecha corta. */
export function timeAgo(value: string | Date, now: Date = new Date()): string {
  const seconds = Math.max(0, Math.round((now.getTime() - new Date(value).getTime()) / 1000))
  if (seconds < 60) return 'justo ahora'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `hace ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `hace ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `hace ${days} d`
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeZone: TIME_ZONE }).format(new Date(value))
}

/** Fecha de hoy (AAAA-MM-DD) en la zona horaria del club. */
export function todayISO(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now)
}

/** "8 dic" / "8 dic 2026" para una fecha AAAA-MM-DD (sin desfase por zona horaria). */
export function formatDateOnly(value: string): string {
  const [y, m, d] = value.split('-').map(Number)
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1)))
}
