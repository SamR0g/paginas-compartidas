import { useState } from 'react'
import { Star } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { useUpdatePost } from '../hooks'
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

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        update.mutate(
          {
            body: body.trim(),
            rating: post.kind === 'review' ? rating : null,
            has_spoiler: spoiler,
            category: post.book_id ? category : 'general',
            spoiler_page: post.book_id && upTo ? Number.parseInt(upTo, 10) : null,
          },
          { onSuccess: onDone },
        )
      }}
    >
      <TextAreaField label="Editar publicación" rows={4} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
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
        <Button type="submit" loading={update.isPending} disabled={!body.trim() && post.image_paths.length === 0}>Guardar cambios</Button>
        <Button variant="ghost" onClick={onDone}>Cancelar</Button>
      </div>
    </form>
  )
}
