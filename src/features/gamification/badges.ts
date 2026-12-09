import {
  Award, BookCheck, BookMarked, Compass, Gem, Crown, Feather, Flame, Heart, Layers, Library, Medal, MessageSquarePlus, MessagesSquare,
  Mountain, PenLine, Share2, Target, Trophy, Users, Vote, Zap, type LucideIcon,
} from 'lucide-react'
import type { BadgeKey } from '@/types'

export type Rarity = 'common' | 'rare' | 'epic'

export const RARITY_LABELS: Record<Rarity, string> = { common: 'Común', rare: 'Rara', epic: 'Épica' }

export interface BadgeDefinition {
  key: BadgeKey
  label: string
  description: string
  icon: LucideIcon
  rarity: Rarity
}

/** Catálogo de insignias; las otorga la base de datos (no el navegador). El orden es el de la vitrina. */
export const BADGES: BadgeDefinition[] = [
  { key: 'first_book', label: 'Primera página', description: 'Termina tu primer libro.', icon: BookCheck, rarity: 'common' },
  { key: 'five_books', label: 'Lector constante', description: 'Termina 5 libros.', icon: Library, rarity: 'common' },
  { key: 'ten_books', label: 'Coleccionista', description: 'Termina 10 libros.', icon: Award, rarity: 'rare' },
  { key: 'twentyfive_books', label: 'Biblioteca viva', description: 'Termina 25 libros.', icon: Crown, rarity: 'epic' },
  { key: 'marathoner', label: 'Maratonista', description: 'Termina un libro de más de 500 páginas.', icon: Mountain, rarity: 'rare' },
  { key: 'pages_1000', label: 'Mil páginas', description: 'Suma 1,000 páginas en libros terminados.', icon: Layers, rarity: 'rare' },
  { key: 'streak_3', label: 'Calentando motores', description: 'Registra tu avance 3 días seguidos.', icon: Zap, rarity: 'common' },
  { key: 'streak_7', label: 'Racha de 7 días', description: 'Registra tu avance 7 días seguidos.', icon: Flame, rarity: 'rare' },
  { key: 'streak_30', label: 'Hábito de hierro', description: 'Registra tu avance 30 días seguidos.', icon: Medal, rarity: 'epic' },
  { key: 'first_post', label: 'Hola, club', description: 'Haz tu primera publicación.', icon: MessageSquarePlus, rarity: 'common' },
  { key: 'first_review', label: 'Primera reseña', description: 'Publica tu primera reseña.', icon: PenLine, rarity: 'common' },
  { key: 'critic', label: 'Crítico literario', description: 'Publica 5 reseñas.', icon: Feather, rarity: 'rare' },
  { key: 'talkative', label: 'Conversador', description: 'Escribe 10 comentarios.', icon: MessagesSquare, rarity: 'common' },
  { key: 'popular', label: 'Voz del club', description: 'Recibe 10 me gusta en tus publicaciones.', icon: Heart, rarity: 'rare' },
  { key: 'open_reader', label: 'Lector abierto', description: 'Comparte tu avance de lectura con el club.', icon: Share2, rarity: 'common' },
  { key: 'voter', label: 'Voz y voto', description: 'Participa en una votación.', icon: Vote, rarity: 'common' },
  { key: 'challenger', label: 'Retador', description: 'Únete a un reto.', icon: Target, rarity: 'common' },
  { key: 'challenge_done', label: 'Meta cumplida', description: 'Completa la meta de un reto.', icon: Trophy, rarity: 'rare' },
  { key: 'genre_explorer', label: 'Explorador de géneros', description: 'Termina libros de 3 géneros distintos.', icon: Compass, rarity: 'rare' },
  { key: 'genre_devotee', label: 'Devoto del género', description: 'Termina 3 libros del mismo género.', icon: BookMarked, rarity: 'rare' },
  { key: 'classic_reader', label: 'Lector de clásicos', description: 'Termina un libro de género Clásico.', icon: Gem, rarity: 'common' },
  { key: 'club_spirit', label: 'Espíritu del club', description: 'Asiste a 5 reuniones.', icon: Users, rarity: 'rare' },
]

export const BADGE_BY_KEY = Object.fromEntries(BADGES.map((b) => [b.key, b])) as Record<BadgeKey, BadgeDefinition>
