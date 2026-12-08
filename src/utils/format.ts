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
