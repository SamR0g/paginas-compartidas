import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/providers/AuthProvider'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { ErrorState, EmptyState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { BookRow } from '@/features/library/components/BookCard'
import type { BookDraft } from '@/features/library/google'
import { useAddBook, useGoogleSearch } from '@/features/library/hooks'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { ALLOWED_IMAGE_TYPES, ImageError, MAX_IMAGE_INPUT_BYTES } from '@/utils/image'

const EMPTY: BookDraft = {
  title: '', authors: [], description: null, cover_url: null, page_count: null,
  published_year: null, language: null, isbn: null, google_books_id: null,
}

function ManualForm({ onSubmit, loading }: { onSubmit: (d: BookDraft, cover: File | null) => void; loading: boolean }) {
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [pages, setPages] = useState('')
  const [description, setDescription] = useState('')
  const [cover, setCover] = useState<File | null>(null)
  const [coverError, setCoverError] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const pagesNum = Number.parseInt(pages, 10)
  const pagesOk = !pages || (pagesNum >= 1 && pagesNum <= 20000)

  useEffect(() => {
    if (!cover) return setPreview(null)
    const url = URL.createObjectURL(cover)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [cover])

  function onFile(file: File | undefined) {
    if (!file) return
    if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) return setCoverError('Usa una imagen JPEG, PNG o WebP.')
    if (file.size > MAX_IMAGE_INPUT_BYTES) return setCoverError('La imagen es demasiado pesada (máximo 10 MB).')
    setCoverError(null)
    setCover(file)
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit(
          {
            ...EMPTY,
            title: title.trim(),
            authors: author.trim() ? [author.trim()] : [],
            page_count: pages ? pagesNum : null,
            description: description.trim() || null,
          },
          cover,
        )
      }}
    >
      <TextField label="Título" required maxLength={300} value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextField label="Autor o autora (opcional)" maxLength={120} value={author} onChange={(e) => setAuthor(e.target.value)} />
      <TextField
        label="Páginas (opcional)"
        inputMode="numeric"
        value={pages}
        onChange={(e) => setPages(e.target.value.replace(/\D/g, ''))}
        error={pagesOk ? undefined : 'Debe estar entre 1 y 20000'}
      />
      <TextAreaField label="Descripción (opcional)" rows={5} maxLength={4000} value={description} onChange={(e) => setDescription(e.target.value)} />

      <div className="space-y-2">
        <span className="block text-sm font-medium">Portada (opcional)</span>
        <div className="flex items-center gap-4">
          <div className="aspect-[2/3] w-20 overflow-hidden rounded-lg border border-dashed border-line bg-sunken">
            {preview && <img src={preview} alt="Vista previa de la portada" className="size-full object-cover" />}
          </div>
          <div className="space-y-2">
            <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} aria-label="Elegir imagen de portada" />
            <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>
              {cover ? 'Cambiar imagen' : 'Subir imagen'}
            </Button>
            {cover && (
              <Button variant="ghost" size="sm" onClick={() => { setCover(null); if (inputRef.current) inputRef.current.value = '' }}>
                Quitar
              </Button>
            )}
            <p className="text-xs text-ink-soft">JPEG, PNG o WebP. Se optimiza antes de subirla.</p>
          </div>
        </div>
        {coverError && <p role="alert" className="text-sm text-danger">{coverError}</p>}
      </div>

      <Button type="submit" loading={loading} disabled={!title.trim() || !pagesOk}>
        Agregar al catálogo
      </Button>
    </form>
  )
}

export function AddBookPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const online = useOnlineStatus()
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState('')
  const [manual, setManual] = useState(false)
  const results = useGoogleSearch(submitted)
  const add = useAddBook(profile?.id ?? '')
  if (!profile) return null

  const pick = (draft: BookDraft, cover: File | null = null) =>
    add.mutate({ draft, cover }, { onSuccess: ({ book }) => navigate(`/libros/${book.id}`) })

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Catálogo</p>
        <h1 className="mt-2 text-4xl">Agregar un libro</h1>
        <p className="mt-3 text-ink-soft">Si ya está en el catálogo, te llevamos a él en lugar de duplicarlo.</p>
      </header>

      {!online && <Alert tone="info">Sin conexión: la búsqueda necesita internet.</Alert>}
      {add.isError && (
        <Alert tone="error">{add.error instanceof ImageError ? add.error.message : 'No se pudo agregar el libro. Intenta de nuevo.'}</Alert>
      )}

      {!manual ? (
        <>
          <form
            className="flex items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              setSubmitted(query)
            }}
          >
            <div className="flex-1">
              <TextField label="Título, autor o ISBN" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ej. Cien años de soledad" />
            </div>
            <Button type="submit" disabled={query.trim().length < 3 || !online}>
              Buscar
            </Button>
          </form>

          {submitted && results.isLoading && <Spinner />}
          {results.isError && <ErrorState title="No pudimos buscar" description="Ni Google Books ni Open Library respondieron. Intenta de nuevo o agrégalo a mano." onRetry={() => results.refetch()} />}
          {results.data && results.data.length === 0 && <EmptyState title="Sin resultados" description="Prueba con otro título o agrégalo a mano." />}
          <ul className="space-y-4">
            {results.data?.map((draft) => (
              <li key={draft.google_books_id} className="rounded-card border border-line bg-surface p-4 shadow-soft">
                <BookRow
                  book={draft}
                  action={
                    <Button size="sm" loading={add.isPending && add.variables?.draft.google_books_id === draft.google_books_id} disabled={add.isPending} onClick={() => pick(draft)}>
                      Agregar
                    </Button>
                  }
                />
              </li>
            ))}
          </ul>
          <button type="button" className="text-sm text-forest underline underline-offset-4" onClick={() => setManual(true)}>
            No lo encuentro: agregarlo a mano
          </button>
        </>
      ) : (
        <>
          <ManualForm onSubmit={pick} loading={add.isPending} />
          <button type="button" className="text-sm text-forest underline underline-offset-4" onClick={() => setManual(false)}>
            Volver a la búsqueda
          </button>
        </>
      )}
    </div>
  )
}
