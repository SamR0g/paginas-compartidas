import { formatDateOnly, formatDateTime } from '@/utils/format'
import type { Challenge, Meeting, Poll } from '@/types'

/** Enlace que abre WhatsApp (app o web) para elegir chat/grupo con el texto ya escrito. */
export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}

const appUrl = (path: string) => `${window.location.origin}${path}`

export function meetingMessage(m: Meeting): string {
  return [
    `📅 *Reunión: ${m.title}*`,
    `🗓 ${formatDateTime(m.starts_at)}`,
    m.location ? `📍 ${m.location}` : null,
    m.book ? `📖 ${m.book.title}` : null,
    m.description ? `\n${m.description}` : null,
    `\nConfirma tu asistencia en Páginas Compartidas:\n${appUrl('/reuniones')}`,
  ].filter(Boolean).join('\n')
}

export function pollMessage(p: Poll): string {
  return [
    `🗳 *Votación: ${p.title}*`,
    p.description ? p.description : null,
    '',
    ...p.options.map((o) => `• ${o.label}`),
    '',
    `⏳ Cierra el ${formatDateTime(p.closes_at)}`,
    `Vota en Páginas Compartidas:\n${appUrl('/votaciones')}`,
  ].filter((l) => l !== null).join('\n')
}

export function challengeMessage(c: Challenge): string {
  return [
    `🏆 *Reto: ${c.title}*`,
    `Leer ${c.goal_books} ${c.goal_books === 1 ? 'libro' : 'libros'} · del ${formatDateOnly(c.starts_on)} al ${formatDateOnly(c.ends_on)}`,
    c.description ? `\n${c.description}` : null,
    `\nÚnete en Páginas Compartidas:\n${appUrl('/retos')}`,
  ].filter(Boolean).join('\n')
}

/** Lectura a ciegas: nunca incluye el título mientras no se haya revelado. */
export function blindReadMessage(hint: string, revealAt: string): string {
  return [
    '🙈 *Lectura a ciegas*',
    `«${hint}»`,
    `Se revela el ${formatDateTime(revealAt)}`,
    `\nMás en Páginas Compartidas:\n${appUrl('/ciegas')}`,
  ].join('\n')
}
