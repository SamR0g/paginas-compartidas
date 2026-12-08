import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { BookMeta } from '@/features/library/components/BookCard'
import { BookCover } from '@/features/library/components/BookCover'
import { ClubReaders } from '@/features/library/components/ClubReaders'
import { StatusPicker } from '@/features/library/components/StatusPicker'
import { Composer } from '@/features/community/components/Composer'
import { Feed } from '@/features/community/components/Feed'
import { EditBookForm } from '@/features/library/components/EditBookForm'
import { useBook, useDeleteBook } from '@/features/library/hooks'
import { CATEGORY_LABELS, type PostCategory } from '@/types'
import { cn } from '@/utils/cn'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function BookPage() {
  const { id } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [category, setCategory] = useState<PostCategory | undefined>(undefined)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const remove = useDeleteBook()
  const valid = Boolean(id && UUID.test(id))
  const book = useBook(valid ? id : undefined)
  if (!profile) return null

  if (!valid) return <EmptyState title="Libro no encontrado" description="El enlace no es válido." />
  if (book.isLoading) return <Spinner />
  if (book.isError) return <ErrorState onRetry={() => book.refetch()} />
  if (!book.data) return <EmptyState title="Libro no encontrado" description="Puede que ya no esté en el catálogo." />

  const b = book.data
  const isAdmin = profile.role === 'admin'
  const canEdit = isAdmin || profile.role === 'moderator' || b.added_by === profile.id
  return (
    <div className="space-y-8">
      <Link to="/libros" className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Biblioteca
      </Link>
      {editing ? (
        <Card>
          <EditBookForm book={b} onDone={() => setEditing(false)} />
        </Card>
      ) : (
        <div className="flex flex-col gap-6 sm:flex-row">
          <BookCover title={b.title} url={b.cover_url} className="w-40 shrink-0 self-start sm:w-48" />
          <div className="min-w-0 space-y-3">
            <h1 className="text-3xl sm:text-4xl">{b.title}</h1>
            <BookMeta book={b} />
            {b.description && <p className="whitespace-pre-line text-[0.95rem] leading-relaxed">{b.description}</p>}
            {(canEdit || isAdmin) && (
              <div className="flex flex-wrap gap-2 pt-2">
                {canEdit && (
                  <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
                    <Pencil className="size-4" aria-hidden /> Editar datos
                  </Button>
                )}
                {isAdmin && (
                  <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
                    <Trash2 className="size-4" aria-hidden /> Eliminar del catálogo
                  </Button>
                )}
              </div>
            )}
            {remove.isError && <Alert tone="error">No se pudo eliminar el libro.</Alert>}
          </div>
        </div>
      )}
      <Card>
        <StatusPicker userId={profile.id} bookId={b.id} pageCount={b.page_count} />
      </Card>
      <section aria-labelledby="club" className="space-y-4">
        <h2 id="club" className="text-xl">
          El club lo está leyendo
        </h2>
        <ClubReaders bookId={b.id} pageCount={b.page_count} />
      </section>
      <section aria-labelledby="resenas" className="space-y-4">
        <h2 id="resenas" className="text-xl">
          Sala de lectura
        </h2>
        <Composer userId={profile.id} fixedBook={{ id: b.id, title: b.title }} />
        <div role="group" aria-label="Filtrar por tema" className="flex flex-wrap gap-2">
          {([undefined, ...(Object.keys(CATEGORY_LABELS) as PostCategory[])] as (PostCategory | undefined)[]).map((c) => (
            <button
              key={c ?? 'all'}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={cn('min-h-9 rounded-full border px-3.5 text-sm transition', category === c ? 'border-forest bg-forest text-forest-ink' : 'border-line bg-surface hover:bg-sunken')}
            >
              {c ? CATEGORY_LABELS[c] : 'Todo'}
            </button>
          ))}
        </div>
        <Feed userId={profile.id} isStaff={isAdmin || profile.role === 'moderator'} bookId={b.id} category={category} emptyText="Cuéntale al club qué te pareció." />
      </section>
      <ConfirmDialog
        open={confirmDelete}
        title="¿Eliminar este libro del catálogo?"
        description="Desaparece para todo el club y de las bibliotecas de quienes lo tienen, con su avance. No se puede deshacer."
        confirmLabel="Eliminar"
        tone="danger"
        loading={remove.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => remove.mutate(b, { onSuccess: () => navigate('/libros', { replace: true }), onSettled: () => setConfirmDelete(false) })}
      />
    </div>
  )
}
