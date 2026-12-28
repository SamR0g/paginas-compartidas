import type { AppNotification } from '@/types'
import { BADGE_BY_KEY } from '@/features/gamification/badges'
import type { BadgeKey } from '@/types'

/** Texto y destino de una notificación. Las inactivas o sin autor se muestran como "Alguien". */
export function describeNotification(n: AppNotification): { text: string; to: string } {
  const who = n.actor?.full_name ?? 'Alguien'
  switch (n.type) {
    case 'post':
      return { text: n.book ? `${who} publicó sobre «${n.book.title}»` : `${who} publicó en la comunidad`, to: n.book_id ? `/libros/${n.book_id}` : '/comunidad' }
    case 'comment':
      return { text: `${who} comentó tu publicación`, to: '/comunidad' }
    case 'reply':
      return { text: `${who} respondió a tu comentario`, to: '/comunidad' }
    case 'comment_like':
      return { text: `A ${who} le gustó tu comentario`, to: '/comunidad' }
    case 'like':
      return { text: `A ${who} le gustó tu publicación`, to: '/comunidad' }
    case 'progress_shared':
      return { text: `${who} compartió su avance${n.book ? ` en «${n.book.title}»` : ''}`, to: n.book_id ? `/libros/${n.book_id}` : '/libros' }
    case 'badge': {
      const badge = n.badge_key ? BADGE_BY_KEY[n.badge_key as BadgeKey] : undefined
      return { text: badge ? `Ganaste la insignia «${badge.label}»` : 'Ganaste una insignia', to: '/pasaporte' }
    }
    case 'announcement':
      return { text: n.announcement ? `Anuncio: «${n.announcement.title}»` : 'Hay un nuevo anuncio', to: '/' }
    case 'meeting':
      return { text: n.meeting ? `Nueva reunión: «${n.meeting.title}»` : 'Hay una nueva reunión', to: '/reuniones' }
    case 'poll':
      return { text: n.poll ? `Nueva votación: «${n.poll.title}»` : 'Hay una nueva votación', to: '/votaciones' }
    case 'letter':
      return { text: 'Alguien te dejó una carta en tu chimenea 🎄', to: '/chimenea' }
    case 'challenge':
      return { text: n.challenge ? `Nuevo reto: «${n.challenge.title}»` : 'Hay un nuevo reto', to: '/retos' }
  }
}
