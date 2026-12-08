import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { BookMeta } from '@/features/library/components/BookCard'
import { BookCover } from '@/features/library/components/BookCover'
import { ClubReaders } from '@/features/library/components/ClubReaders'
import { StatusPicker } from '@/features/library/components/StatusPicker'
import { useBook } from '@/features/library/hooks'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function BookPage() {
  const { id } = useParams()
  const { profile } = useAuth()
  const valid = Boolean(id && UUID.test(id))
  const book = useBook(valid ? id : undefined)
  if (!profile) return null

  if (!valid) return <EmptyState title="Libro no encontrado" description="El enlace no es válido." />
  if (book.isLoading) return <Spinner />
  if (book.isError) return <ErrorState onRetry={() => book.refetch()} />
  if (!book.data) return <EmptyState title="Libro no encontrado" description="Puede que ya no esté en el catálogo." />

  const b = book.data
  return (
    <div className="space-y-8">
      <Link to="/libros" className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Biblioteca
      </Link>
      <div className="flex flex-col gap-6 sm:flex-row">
        <BookCover title={b.title} url={b.cover_url} className="w-40 shrink-0 self-start sm:w-48" />
        <div className="min-w-0 space-y-3">
          <h1 className="text-3xl sm:text-4xl">{b.title}</h1>
          <BookMeta book={b} />
          {b.description && <p className="whitespace-pre-line text-[0.95rem] leading-relaxed">{b.description}</p>}
        </div>
      </div>
      <Card>
        <StatusPicker userId={profile.id} bookId={b.id} pageCount={b.page_count} />
      </Card>
      <section aria-labelledby="club" className="space-y-4">
        <h2 id="club" className="text-xl">
          El club lo está leyendo
        </h2>
        <ClubReaders bookId={b.id} pageCount={b.page_count} />
      </section>
    </div>
  )
}
