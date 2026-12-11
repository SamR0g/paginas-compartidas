import { useEffect, useMemo, useRef, useState } from 'react'
import { ImagePlus, Star, X } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { useCatalog } from '@/features/library/hooks'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { useCreatePost } from '../hooks'
import { ImageError } from '@/utils/image'
import { cn } from '@/utils/cn'
import { CATEGORY_LABELS, type Book, type PostCategory } from '@/types'

type Picked = Pick<Book, 'id' | 'title'>

function BookPicker({ value, onChange }: { value: Picked | null; onChange: (b: Picked | null) => void }) {
  const [search, setSearch] = useState('')
  const results = useCatalog(search)
  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-sunken px-4 py-2.5 text-sm">
        <span className="min-w-0 truncate">
          Sobre <strong className="font-medium">{value.title}</strong>
        </span>
        <button type="button" aria-label="Quitar libro" onClick={() => onChange(null)} className="grid size-8 place-items-center rounded-full hover:bg-surface">
          <X className="size-4" aria-hidden />
        </button>
      </div>
    )
  }
  return (
    <div className="space-y-2">
      <TextField label="Libro (opcional)" type="search" placeholder="Busca un libro del catálogo" value={search} onChange={(e) => setSearch(e.target.value)} />
      {search.trim() && (
        <ul className="max-h-48 divide-y divide-line overflow-auto rounded-xl border border-line bg-surface">
          {results.data?.slice(0, 6).map((b) => (
            <li key={b.id}>
              <button type="button" onClick={() => onChange({ id: b.id, title: b.title })} className="min-h-11 w-full px-4 py-2 text-left text-sm hover:bg-sunken">
                {b.title}
                {b.authors[0] && <span className="text-ink-soft"> · {b.authors[0]}</span>}
              </button>
            </li>
          ))}
          {results.data?.length === 0 && <li className="px-4 py-3 text-sm text-ink-soft">Sin resultados en el catálogo.</li>}
        </ul>
      )}
    </div>
  )
}

/** Publicar algo al club: una nota, o una reseña (requiere libro y admite calificación). */
export function Composer({ userId, fixedBook }: { userId: string; fixedBook?: Picked }) {
  const online = useOnlineStatus()
  const create = useCreatePost(userId)
  const [body, setBody] = useState('')
  const [book, setBook] = useState<Picked | null>(fixedBook ?? null)
  const [review, setReview] = useState(false)
  const [rating, setRating] = useState<number | null>(null)
  const [spoiler, setSpoiler] = useState(false)
  const [category, setCategory] = useState<PostCategory>('general')
  const [upTo, setUpTo] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const picker = useRef<HTMLInputElement>(null)
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files])
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews])

  const effectiveBook = fixedBook ?? book
  const isReview = review && Boolean(effectiveBook)
  const canSend = (body.trim().length > 0 || files.length > 0) && online

  return (
    <form
      className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft"
      onSubmit={(e) => {
        e.preventDefault()
        create.mutate(
          {
            kind: isReview ? 'review' : 'post',
            body: body.trim(),
            book_id: effectiveBook?.id ?? null,
            rating: isReview ? rating : null,
            has_spoiler: spoiler,
            category: effectiveBook ? category : 'general',
            spoiler_page: effectiveBook && upTo ? Number.parseInt(upTo, 10) : null,
            files,
          },
          {
            onSuccess: () => {
              setBody('')
              setRating(null)
              setSpoiler(false)
              setReview(false)
              setCategory('general')
              setUpTo('')
              setFiles([])
              if (!fixedBook) setBook(null)
            },
          },
        )
      }}
    >
      <TextAreaField label={isReview ? 'Tu reseña' : '¿Qué estás leyendo o pensando?'} rows={3} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
      <input
        ref={picker}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? [])
          setFiles((cur) => [...cur, ...picked].slice(0, 4))
          e.target.value = ''
        }}
      />
      {previews.length > 0 && (
        <ul className="grid grid-cols-4 gap-2">
          {previews.map((src, i) => (
            <li key={src} className="relative aspect-square overflow-hidden rounded-lg bg-sunken">
              <img src={src} alt={`Foto ${i + 1}`} className="size-full object-cover" />
              <button type="button" aria-label="Quitar foto" onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-ink/80 text-paper">
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button type="button" variant="secondary" size="sm" disabled={files.length >= 4} onClick={() => picker.current?.click()}>
        <ImagePlus className="size-4" aria-hidden /> {files.length ? `Fotos (${files.length}/4)` : 'Añadir fotos'}
      </Button>
      {!fixedBook && <BookPicker value={book} onChange={(b) => { setBook(b); if (!b) setReview(false) }} />}

      {effectiveBook && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm font-medium">
            Tema
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PostCategory)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-line bg-surface px-3 font-normal focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30"
            >
              {(Object.keys(CATEGORY_LABELS) as PostCategory[]).map((c) => (
                <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
              ))}
            </select>
          </label>
          <TextField
            label="Habla hasta la página (opcional)"
            inputMode="numeric"
            value={upTo}
            onChange={(e) => setUpTo(e.target.value.replace(/\D/g, '').slice(0, 5))}
            hint="Quien vaya antes verá un aviso de spoiler"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        {effectiveBook && (
          <label className="flex min-h-9 items-center gap-2">
            <input type="checkbox" className="size-4 accent-[var(--color-forest)]" checked={review} onChange={(e) => setReview(e.target.checked)} />
            Es una reseña
          </label>
        )}
        <label className="flex min-h-9 items-center gap-2">
          <input type="checkbox" className="size-4 accent-[var(--color-forest)]" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} />
          Contiene spoilers
        </label>
      </div>

      {isReview && (
        <div role="radiogroup" aria-label="Calificación" className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} de 5`} onClick={() => setRating(rating === n ? null : n)} className="grid size-9 place-items-center rounded-full hover:bg-sunken">
              <Star className={cn('size-5', (rating ?? 0) >= n ? 'fill-bronze text-bronze' : 'text-line')} aria-hidden />
            </button>
          ))}
        </div>
      )}

      {create.isError && <Alert tone="error">{create.error instanceof ImageError ? create.error.message : 'No se pudo publicar. Intenta de nuevo.'}</Alert>}
      <Button type="submit" loading={create.isPending} disabled={!canSend}>
        Publicar
      </Button>
    </form>
  )
}
