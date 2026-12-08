import type { ReactNode } from 'react'
import { BookCover } from './BookCover'
import type { Book } from '@/types'

export function BookMeta({ book }: { book: Pick<Book, 'authors' | 'published_year' | 'page_count'> }) {
  const parts = [book.authors.join(', '), book.published_year, book.page_count ? `${book.page_count} págs.` : null].filter(Boolean)
  return <p className="text-sm text-ink-soft">{parts.join(' · ') || 'Sin datos del autor'}</p>
}

export function BookRow({ book, action, badge }: { book: Pick<Book, 'title' | 'authors' | 'cover_url' | 'published_year' | 'page_count'>; action?: ReactNode; badge?: ReactNode }) {
  return (
    <div className="flex gap-4">
      <BookCover title={book.title} url={book.cover_url} className="w-16 shrink-0 sm:w-20" />
      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="line-clamp-2 text-lg leading-snug">{book.title}</h3>
        <BookMeta book={book} />
        {badge}
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  )
}
