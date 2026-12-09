import { useMemo, useRef, useState } from 'react'
import { ImagePlus, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DownloadImageButton } from '@/components/ui/DownloadImageButton'
import { Alert } from '@/components/ui/Alert'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { useAvatarUrl } from '@/features/profile/hooks'
import { ImageError } from '@/utils/image'
import { useAddComment, useCommentImageUrl, useComments, useDeleteComment } from '../hooks'
import { timeAgo } from '@/utils/format'
import type { PostComment } from '@/types'

function CommentRow({ comment, canDelete, onDelete }: { comment: PostComment; canDelete: boolean; onDelete: () => void }) {
  const url = useAvatarUrl(comment.author?.avatar_path)
  const name = comment.author?.full_name ?? 'Integrante'
  const imageUrl = useCommentImageUrl(comment.image_path)
  const [zoom, setZoom] = useState(false)
  return (
    <li className="flex gap-3">
      <Avatar name={name} url={url} size="sm" />
      <div className="min-w-0 flex-1 rounded-xl bg-sunken px-3.5 py-2.5">
        <p className="text-sm">
          {comment.author?.username ? (
            <Link to={`/u/${comment.author.username}`} className="font-medium hover:underline">{name}</Link>
          ) : (
            <span className="font-medium">{name}</span>
          )}
          <span className="text-ink-soft"> · {timeAgo(comment.created_at)}</span>
        </p>
        {comment.body && <p className="mt-0.5 whitespace-pre-line break-words text-[0.95rem]">{comment.body}</p>}
        {imageUrl && (
          <button type="button" onClick={() => setZoom(true)} className="mt-2 block" aria-label="Ver imagen">
            <img src={imageUrl} alt="Imagen del comentario" loading="lazy" className="max-h-64 rounded-lg object-cover" />
          </button>
        )}
        {zoom && imageUrl && (
          <div className="fixed inset-0 z-[150] grid place-items-center bg-black/85 p-4" role="dialog" aria-modal="true" onClick={() => setZoom(false)}>
            <img src={imageUrl} alt="Imagen del comentario" className="max-h-[85vh] max-w-full rounded-lg object-contain" />
            <div className="absolute right-4 top-4 flex gap-2">
              <DownloadImageButton url={imageUrl} name="imagen-comentario" />
              <button type="button" aria-label="Cerrar" className="grid size-11 place-items-center rounded-full bg-white/15 text-white"><X className="size-5" aria-hidden /></button>
            </div>
          </div>
        )}
      </div>
      {canDelete && (
        <button type="button" aria-label="Eliminar comentario" onClick={onDelete} className="grid size-9 place-items-center self-start rounded-full text-ink-soft hover:bg-danger-soft hover:text-danger">
          <Trash2 className="size-4" aria-hidden />
        </button>
      )}
    </li>
  )
}

export function Comments({ postId, userId, isStaff }: { postId: string; userId: string; isStaff: boolean }) {
  const comments = useComments(postId, true)
  const add = useAddComment(userId, postId)
  const remove = useDeleteComment(postId)
  const [body, setBody] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const preview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image])

  return (
    <div className="space-y-3 border-t border-line pt-4">
      {comments.isLoading && <Spinner />}
      {comments.isError && <Alert tone="error">No se pudieron cargar los comentarios.</Alert>}
      <ul className="space-y-3">
        {comments.data?.map((c) => (
          <CommentRow key={c.id} comment={c} canDelete={isStaff || c.author_id === userId} onDelete={() => remove.mutate({ id: c.id, image_path: c.image_path })} />
        ))}
      </ul>
      {preview && (
        <div className="relative w-fit">
          <img src={preview} alt="Imagen por enviar" className="max-h-40 rounded-lg" />
          <button type="button" aria-label="Quitar imagen" onClick={() => setImage(null)} className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full bg-ink text-paper">
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (body.trim() || image) add.mutate({ body: body.trim(), image }, { onSuccess: () => { setBody(''); setImage(null) } })
        }}
      >
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { setImage(e.target.files?.[0] ?? null); e.target.value = '' }} />
        <button type="button" aria-label="Adjuntar imagen" onClick={() => file.current?.click()} className="grid size-11 shrink-0 place-items-center rounded-full border border-line hover:bg-sunken max-lg:size-12">
          <ImagePlus className="size-5" aria-hidden />
        </button>
        <input
          aria-label="Escribe un comentario"
          placeholder="Escribe un comentario"
          maxLength={1000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 max-lg:min-h-12 focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30"
        />
        <Button type="submit" size="sm" loading={add.isPending} disabled={!body.trim() && !image}>
          Enviar
        </Button>
      </form>
      {(add.isError || remove.isError) && (
        <Alert tone="error">{add.error instanceof ImageError ? add.error.message : 'No se pudo completar la acción.'}</Alert>
      )}
    </div>
  )
}
