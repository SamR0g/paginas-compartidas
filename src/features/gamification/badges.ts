import { Award, BookCheck, Flame, Library, MessagesSquare, PenLine, type LucideIcon } from 'lucide-react'
import type { BadgeKey } from '@/types'

export interface BadgeDefinition {
  key: BadgeKey
  label: string
  description: string
  icon: LucideIcon
}

/** Catálogo de insignias; las otorga la base de datos (no el navegador). */
export const BADGES: BadgeDefinition[] = [
  { key: 'first_book', label: 'Primer libro', description: 'Terminaste tu primer libro.', icon: BookCheck },
  { key: 'five_books', label: 'Lector constante', description: 'Terminaste 5 libros.', icon: Library },
  { key: 'ten_books', label: 'Biblioteca viva', description: 'Terminaste 10 libros.', icon: Award },
  { key: 'first_review', label: 'Primera reseña', description: 'Publicaste tu primera reseña.', icon: PenLine },
  { key: 'talkative', label: 'Conversador', description: 'Escribiste 10 comentarios.', icon: MessagesSquare },
  { key: 'streak_7', label: 'Racha de 7 días', description: 'Registraste tu avance 7 días seguidos.', icon: Flame },
]

export const BADGE_BY_KEY = Object.fromEntries(BADGES.map((b) => [b.key, b])) as Record<BadgeKey, BadgeDefinition>
