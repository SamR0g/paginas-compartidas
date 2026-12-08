import type { Post, ReadingStatus } from '@/types'

export interface MyBookProgress {
  status: ReadingStatus
  current_page: number | null
}

export type SpoilerState = { hidden: false } | { hidden: true; reason: string }

/**
 * Decide si el texto de una publicación debe ocultarse:
 * - Las propias nunca se ocultan.
 * - Si el autor marcó "contiene spoilers", se oculta hasta que se toque.
 * - Si indicó hasta qué página llega y tú vas antes (o no has empezado el libro), se advierte.
 *   Quien ya terminó el libro lo ve directo.
 */
export function spoilerState(
  post: Pick<Post, 'author_id' | 'book_id' | 'has_spoiler' | 'spoiler_page'>,
  me: string,
  mine: MyBookProgress | undefined,
): SpoilerState {
  if (post.author_id === me) return { hidden: false }
  if (post.has_spoiler) return { hidden: true, reason: 'Contiene spoilers' }
  if (post.book_id && post.spoiler_page && mine?.status !== 'read') {
    const page = mine?.current_page ?? 0
    if (page < post.spoiler_page) {
      return { hidden: true, reason: `Habla hasta la página ${post.spoiler_page}; tú vas en la ${page}` }
    }
  }
  return { hidden: false }
}
