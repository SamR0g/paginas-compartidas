import { useState } from 'react'
import { useAuth } from '@/app/providers/AuthProvider'
import { SingleImagePicker } from '@/components/ui/SingleImagePicker'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { useUpdateBook } from '../hooks'
import type { Book } from '@/types'

const GENRES = ['Novela', 'Cuento', 'Fantasía', 'Ciencia ficción', 'Misterio', 'Terror', 'Romance', 'Histórica', 'Biografía', 'Ensayo', 'Poesía', 'Juvenil', 'Clásico', 'Autoayuda']

/** Corrige los datos de un libro (lo puede hacer quien lo agregó o el staff; la base de datos lo exige). */
export function EditBookForm({ book, onDone }: { book: Book; onDone: () => void }) {
  const { profile } = useAuth()
  const update = useUpdateBook(book.id)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [title, setTitle] = useState(book.title)
  const [authors, setAuthors] = useState(book.authors.join(', '))
  const [pages, setPages] = useState(book.page_count ? String(book.page_count) : '')
  const [description, setDescription] = useState(book.description ?? '')
  const [genre, setGenre] = useState(book.genre ?? '')
  const pagesNum = Number.parseInt(pages, 10)
  const pagesOk = !pages || (pagesNum >= 1 && pagesNum <= 20000)

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        update.mutate(
          {
            edit: {
              title: title.trim(),
              authors: authors.split(',').map((a) => a.trim()).filter(Boolean).slice(0, 10),
              page_count: pages ? pagesNum : null,
              description: description.trim() || null,
              genre: genre.trim() || null,
            },
            cover: coverFile && profile ? { file: coverFile, userId: profile.id } : null,
          },
          { onSuccess: onDone },
        )
      }}
    >
      {!book.cover_url && (
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Portada</p>
          <p className="text-sm text-ink-soft">Este libro aún no tiene portada. Puedes subir una foto.</p>
          <SingleImagePicker file={coverFile} onChange={setCoverFile} label="Subir portada" />
        </div>
      )}
      <TextField label="Título" required maxLength={300} value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextField label="Autores (separados por coma)" maxLength={300} value={authors} onChange={(e) => setAuthors(e.target.value)} />
      <TextField
        label="Páginas"
        inputMode="numeric"
        value={pages}
        onChange={(e) => setPages(e.target.value.replace(/\D/g, ''))}
        error={pagesOk ? undefined : 'Debe estar entre 1 y 20000'}
      />
      <TextField label="Género" list="book-genres" maxLength={40} value={genre} onChange={(e) => setGenre(e.target.value)} />
      <datalist id="book-genres">
        {GENRES.map((g) => (
          <option key={g} value={g} />
        ))}
      </datalist>
      <TextAreaField label="Descripción" rows={6} maxLength={4000} value={description} onChange={(e) => setDescription(e.target.value)} />
      {update.isError && <Alert tone="error">No se pudo guardar. Intenta de nuevo.</Alert>}
      <div className="flex gap-3">
        <Button type="submit" loading={update.isPending} disabled={!title.trim() || !pagesOk}>
          Guardar cambios
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
