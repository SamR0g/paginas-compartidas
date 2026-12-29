import { Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BookCover } from '@/features/library/components/BookCover'
import type { StatBook } from '../api'

/** Lista numerada de libros con portada; `metric` decide qué dato destacar. */
export function TopBooks({ books, metric }: { books: StatBook[]; metric: 'readers' | 'rating' }) {
  if (books.length === 0) return <p className="text-sm text-ink-soft">Sin datos todavía.</p>
  return (
    <ol className="space-y-3">
      {books.map((b, i) => (
        <li key={b.book_id}>
          <Link to={`/libros/${b.book_id}`} className="flex items-center gap-3 rounded-lg p-1 transition hover:bg-sunken">
            <span className="w-5 text-center font-serif text-lg text-bronze">{i + 1}</span>
            <BookCover title={b.title} url={b.cover_url} className="w-10 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 font-medium leading-snug">{b.title}</span>
              <span className="block truncate text-sm text-ink-soft">{b.authors.join(', ')}</span>
            </span>
            <span className="shrink-0 text-sm font-medium tabular-nums">
              {metric === 'readers' ? (
                `${b.readers} ${b.readers === 1 ? 'lector' : 'lectores'}`
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Star className="size-4 fill-bronze text-bronze" aria-hidden />
                  {b.avg_rating}
                </span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  )
}
