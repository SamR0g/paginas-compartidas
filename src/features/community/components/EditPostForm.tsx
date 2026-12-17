import { useEffect, useMemo, useRef, useState } from 'react'
import { ImagePlus, Star, X } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { usePostImageUrls, useUpdatePost } from '../hooks'
import { cn } from '@/utils/cn'
import { CATEGORY_LABELS, type Post, type PostCategory } from '@/types'

/** Edición de una publicación propia: texto, tema, página de spoiler, aviso de spoiler y calificación. */
export function EditPostForm({ post, onDone }: { post: Post; onDone: () => void }) {
  const update = useUpdatePost(post.id)
  const [body, setBody] = useState(post.body)
  const [rating, setRating] = useState<number | null>(post.rating)
  const [spoiler, setSpoiler] = useState(post.has_spoiler)
  const [category, setCategory] = useState<PostCategory>(post.category)
  const [upTo, setUpTo] = useState(post.spoiler_page ? String(post.spoiler_page) : '')
  const [kept, setKept] = useState<string[]>(post.image_paths)
  const [added, setAdded] = useState<File[]>([])
  const picker = useRef<HTMLInputElement>(null)
  const keptUrls = usePostImageUrls(post.image_paths)
  const addedPreviews = useMemo(() => added.map((f) => URL.createObjectURL(f)), [added])
  useEffect(() => () => addedPreviews.forEach((u) => URL.revokeObjectURL(u)), [addedPreviews])
  const totalPhotos = kept.length + added.length
  const photosChanged = kept.length !== post.image_paths.length || added.length > 0

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        update.mutate(
          {
            edit: {
              body: body.trim(),
              rating: post.kind === 'review' ? rating : null,
              has_spoiler: spoiler,
              category: post.book_id ? category : 'general',
              spoiler_page: post.book_id && upTo ? Number.parseInt(upTo, 10) : null,
            },
            photos: photosChanged ? { userId: post.author_id, keep: kept, removed: post.image_paths.filter((p) => !kept.includes(p)), files: added } : undefined,
          },
          { onSuccess: onDone },
        )
      }}
    >
      <TextAreaField label="Editar publicación" rows={4} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
      <input
        ref={picker}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => {
          const room = 4 - totalPhotos
          setAdded((cur) => [...cur, ...Array.from(e.target.files ?? []).slice(0, Math.max(room, 0))])
          e.target.value = ''
        }}
      />
      {(kept.length > 0 || added.length > 0) && (
        <ul className="grid grid-cols-4 gap-2">
          {kept.map((path) => (
            <li key={path} className="relative aspect-square overflow-hidden rounded-lg bg-sunken">
              {keptUrls?.[post.image_paths.indexOf(path)] && <img src={keptUrls[post.image_paths.indexOf(path)]} alt="Foto de la publicación" className="size-full object-cover" />}
              <button type="button" aria-label="Quitar foto" onClick={() => setKept((cur) => cur.filter((p) => p !== path))} className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-ink/80 text-paper">
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
          {addedPreviews.map((src, i) => (
            <li key={src} className="relative aspect-square overflow-hidden rounded-lg bg-sunken">
              <img src={src} alt={`Foto nueva ${i + 1}`} className="size-full object-cover" />
              <button type="button" aria-label="Quitar foto" onClick={() => setAdded((cur) => cur.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-ink/80 text-paper">
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button type="button" variant="secondary" size="sm" disabled={totalPhotos >= 4} onClick={() => picker.current?.click()}>
        <ImagePlus className="size-4" aria-hidden /> {totalPhotos ? `Fotos (${totalPhotos}/4)` : 'Añadir fotos'}
      </Button>
      {post.book_id && (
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
          <TextField label="Habla hasta la página (opcional)" inputMode="numeric" value={upTo} onChange={(e) => setUpTo(e.target.value.replace(/\D/g, '').slice(0, 5))} />
        </div>
      )}
      <label className="flex min-h-9 items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-[var(--color-forest)]" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} />
        Contiene spoilers
      </label>
      {post.kind === 'review' && (
        <div role="radiogroup" aria-label="Calificación" className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} de 5`} onClick={() => setRating(rating === n ? null : n)} className="grid size-9 place-items-center rounded-full hover:bg-sunken">
              <Star className={cn('size-5', (rating ?? 0) >= n ? 'fill-bronze text-bronze' : 'text-line')} aria-hidden />
            </button>
          ))}
        </div>
      )}
      {update.isError && <Alert tone="error">No se pudo guardar. Intenta de nuevo.</Alert>}
      <div className="flex gap-3">
        <Button type="submit" loading={update.isPending} disabled={!body.trim() && totalPhotos === 0}>Guardar cambios</Button>
        <Button variant="ghost" onClick={onDone}>Cancelar</Button>
      </div>
    </form>
  )
}
