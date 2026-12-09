import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Dices, Plus, Search, Trash2 } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Card } from '@/components/ui/Card'
import { TextField } from '@/components/ui/Field'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { ProgressBar } from '@/features/library/components/ProgressBar'
import { progressPercent } from '@/features/library/progress'
import { BookRow } from '@/features/library/components/BookCard'
import { useCatalog, useDeleteBook, useMyShelf } from '@/features/library/hooks'
import { STATUS_LABELS, type Book, type ReadingStatus } from '@/types'
import { cn } from '@/utils/cn'

type Tab = 'mine' | 'catalog'
const FILTERS: (ReadingStatus | 'all')[] = ['all', 'reading', 'want_to_read', 'read', 'abandoned']

function MyShelf({ userId }: { userId: string }) {
  const shelf = useMyShelf(userId)
  const [filter, setFilter] = useState<ReadingStatus | 'all'>('all')

  if (shelf.isLoading) return <Spinner />
  if (shelf.isError) return <ErrorState onRetry={() => shelf.refetch()} />
  const rows = (shelf.data ?? []).filter((r) => filter === 'all' || r.status === filter)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              'min-h-9 rounded-full border px-3.5 text-sm transition',
              filter === f ? 'border-forest bg-forest text-forest-ink' : 'border-line bg-surface hover:bg-sunken',
            )}
          >
            {f === 'all' ? 'Todos' : STATUS_LABELS[f]}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title={filter === 'all' ? 'Tu biblioteca está vacía' : 'Nada en esta lista'}
          description="Abre un libro del catálogo y márcalo como quiero leer, leyendo o leído."
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {rows.map((row) => (
            <li key={row.book_id}>
              <Link to={`/libros/${row.book_id}`} className="block rounded-card border border-line bg-surface p-4 shadow-soft transition hover:shadow-lift">
                <BookRow book={row.book} badge={
                    <div className="space-y-2">
                      <Badge tone="forest">{STATUS_LABELS[row.status]}</Badge>
                      {row.status === 'reading' && progressPercent(row.current_page, row.book.page_count) !== null && (
                        <ProgressBar percent={progressPercent(row.current_page, row.book.page_count) ?? 0} label="Avance" />
                      )}
                      {row.status === 'reading' && progressPercent(row.current_page, row.book.page_count) === null && (row.current_page ?? 0) > 0 && (
                        <p className="text-xs text-ink-soft">Página {row.current_page}</p>
                      )}
                    </div>
                  }
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Catalog({ isAdmin }: { isAdmin: boolean }) {
  const [search, setSearch] = useState('')
  const [toDelete, setToDelete] = useState<Book | null>(null)
  const remove = useDeleteBook()
  const catalog = useCatalog(search)
  return (
    <div className="space-y-5">
      <div className="relative">
        <TextField label="Buscar en el catálogo" type="search" placeholder="Título del libro" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Search className="pointer-events-none absolute right-4 top-[2.55rem] size-4 text-ink-soft" aria-hidden />
      </div>
      {catalog.isLoading ? (
        <Spinner />
      ) : catalog.isError ? (
        <ErrorState onRetry={() => catalog.refetch()} />
      ) : catalog.data?.length === 0 ? (
        <EmptyState
          title={search ? 'No encontramos ese título' : 'El catálogo está vacío'}
          description="Agrégalo tú: lo buscamos en Google Books y queda disponible para todo el club."
          action={
            <Link to="/libros/nuevo" className="font-medium text-forest underline underline-offset-4">
              Agregar un libro
            </Link>
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {catalog.data?.map((book) => (
            <li key={book.id} className="relative">
              <Link to={`/libros/${book.id}`} className={cn('block rounded-card border border-line bg-surface p-4 shadow-soft transition hover:shadow-lift', isAdmin && 'pr-14')}>
                <BookRow book={book} />
              </Link>
              {isAdmin && (
                <button
                  type="button"
                  aria-label={`Eliminar ${book.title}`}
                  onClick={() => setToDelete(book)}
                  className="absolute right-3 top-3 grid size-10 place-items-center rounded-full text-danger transition hover:bg-danger-soft"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {remove.isError && <Alert tone="error">No se pudo eliminar el libro.</Alert>}
      <ConfirmDialog
        open={toDelete !== null}
        title="¿Eliminar este libro del catálogo?"
        description={`«${toDelete?.title ?? ''}» desaparece para todo el club y de las bibliotecas de quienes lo tienen, con su avance. No se puede deshacer.`}
        confirmLabel="Eliminar"
        tone="danger"
        loading={remove.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && remove.mutate(toDelete, { onSettled: () => setToDelete(null) })}
      />
    </div>
  )
}

export function LibraryPage() {
  const { profile } = useAuth()
  const [tab, setTab] = useState<Tab>('mine')
  if (!profile) return null
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Biblioteca</p>
          <h1 className="mt-2 text-4xl sm:text-5xl">Nuestros libros</h1>
        </div>
        <div className="flex flex-wrap gap-3">
        <Link to="/ruleta" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-5 font-medium transition hover:bg-sunken">
          <Dices className="size-4" aria-hidden /> Ruleta
        </Link>
        <Link
          to="/libros/nuevo"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 font-medium text-forest-ink shadow-soft transition hover:brightness-110"
        >
          <Plus className="size-4" aria-hidden /> Agregar libro
        </Link>
        </div>
      </header>
      <div role="tablist" aria-label="Secciones" className="flex gap-1 rounded-full bg-sunken p-1">
        {(
          [
            ['mine', 'Mi biblioteca'],
            ['catalog', 'Catálogo del club'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn('min-h-10 flex-1 rounded-full px-4 text-sm font-medium transition', tab === id ? 'bg-surface shadow-soft' : 'text-ink-soft')}
          >
            {label}
          </button>
        ))}
      </div>
      <Card className="border-0 bg-transparent p-0 shadow-none">{tab === 'mine' ? <MyShelf userId={profile.id} /> : <Catalog isAdmin={profile.role === 'admin'} />}</Card>
    </div>
  )
}
