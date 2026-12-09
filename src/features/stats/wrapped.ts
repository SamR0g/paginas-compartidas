import type { ClubStats } from './api'

export interface Slide {
  eyebrow: string
  title: string
  text?: string
  cover?: string | null
  coverTitle?: string
  /** Cifra grande que se anima contando hasta el valor. */
  count?: number
  /** Fondo de la diapositiva. */
  tone: 'forest' | 'bronze' | 'night' | 'sage'
}

const n = (v: number) => v.toLocaleString('es-MX')
const plural = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`

/** Construye las diapositivas de "Nuestro año entre páginas" a partir de los agregados; omite las que no tengan datos. */
export function buildSlides(s: ClubStats): Slide[] {
  const slides: Slide[] = [{ eyebrow: 'Páginas Compartidas', title: `Nuestro año entre páginas ${s.year}`, text: 'Lo que leímos y vivimos juntos.', tone: 'forest' }]
  if (s.books_finished === 0) {
    slides.push({ eyebrow: 'Todavía', title: 'Aún no hay libros terminados', text: 'Marca libros como leídos y vuelve a ver este resumen.', tone: 'night' })
    return slides
  }
  slides.push({
    eyebrow: 'En total leímos',
    count: s.books_finished,
    title: s.books_finished === 1 ? 'libro' : 'libros',
    text: `Terminados por ${plural(s.readers, 'integrante', 'integrantes')}.`,
    tone: 'night',
  })
  if (s.pages > 0) slides.push({ eyebrow: 'Y recorrimos', count: s.pages, title: s.pages === 1 ? 'página' : 'páginas', text: 'Una tras otra, entre todos.', tone: 'bronze' })
  const top = s.top_books[0]
  if (top) slides.push({ eyebrow: 'El más leído', title: top.title, text: top.authors.join(', ') || undefined, cover: top.cover_url, coverTitle: top.title, tone: 'sage' })
  const best = s.best_rated[0]
  if (best && best.avg_rating) {
    slides.push({ eyebrow: 'El mejor calificado', title: best.title, text: `${best.avg_rating} de 5 estrellas`, cover: best.cover_url, coverTitle: best.title, tone: 'forest' })
  }
  const genre = s.genres.find((g) => g.name !== 'Sin género')
  if (genre) slides.push({ eyebrow: 'Género favorito', title: genre.name, text: `${plural(genre.count, 'lectura', 'lecturas')} este año.`, tone: 'bronze' })
  const author = s.authors[0]
  if (author) slides.push({ eyebrow: 'Autor del año', title: author.name, tone: 'night' })
  if (s.longest_book) {
    slides.push({
      eyebrow: 'El más largo',
      title: s.longest_book.title,
      text: `${plural(s.longest_book.page_count, 'página', 'páginas')}.`,
      cover: s.longest_book.cover_url,
      coverTitle: s.longest_book.title,
      tone: 'sage',
    })
  }
  const bestMonth = s.monthly.reduce<ClubStats['monthly'][number] | undefined>((a, m) => (!a || m.books > a.books ? m : a), undefined)
  if (bestMonth && bestMonth.books > 0) {
    const name = new Intl.DateTimeFormat('es-MX', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(s.year, bestMonth.month - 1, 1)))
    slides.push({ eyebrow: 'Mes más lector', title: name.charAt(0).toUpperCase() + name.slice(1), text: `${plural(bestMonth.books, 'libro terminado', 'libros terminados')}.`, tone: 'forest' })
  }
  slides.push({
    eyebrow: 'Entre todos',
    title: `${n(s.posts)} publicaciones`,
    text: `${plural(s.reviews, 'reseña', 'reseñas')}, ${plural(s.comments, 'comentario', 'comentarios')} y ${plural(s.meetings.length, 'reunión', 'reuniones')}.`,
    tone: 'bronze',
  })
  const member = s.top_members[0]
  if (member) slides.push({ eyebrow: 'Quien más aportó', title: member.full_name, text: `${plural(member.points, 'aporte', 'aportes')} al club.`, tone: 'night' })
  slides.push({ eyebrow: 'Gracias', title: '¡Por otro año de lecturas!', text: 'Que el próximo tenga aún más páginas.', tone: 'forest' })
  return slides
}
