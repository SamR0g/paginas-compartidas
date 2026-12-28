import { useMemo, useRef, useState } from 'react'
import { useAuth } from '@/app/providers/AuthProvider'
import { Heart, ImagePlus, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ImageViewer } from '@/components/ui/ImageViewer'
import { Alert } from '@/components/ui/Alert'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { useAvatarUrl } from '@/features/profile/hooks'
import { ImageError } from '@/utils/image'
import { useAddComment, useCommentImageUrl, useCommentLike, useComments, useDeleteComment } from '../hooks'
import { LikersDialog } from './LikesSummary'
import { cn } from '@/utils/cn'
import { firstName } from '@/utils/format'
import { timeAgo } from '@/utils/format'
import type { PostComment } from '@/types'

function CommentRow({ comment, canDelete, onDelete, userId, onReply, onLike, reply = false }: {
  comment: PostComment; canDelete: boolean; onDelete: () => void; userId: string
  onReply: () => void; onLike: (liked: boolean) => void; reply?: boolean
}) {
  const url = useAvatarUrl(comment.author?.avatar_path)
  const name = comment.author?.full_name ?? 'Integrante'
  const imageUrl = useCommentImageUrl(comment.image_path)
  const [zoom, setZoom] = useState(false)
  const [showLikers, setShowLikers] = useState(false)
  const liked = comment.likes.some((l) => l.user?.id === userId)
  const count = comment.likes.length
  return (
    <li className="flex gap-2.5">
      <Avatar name={name} url={url} size="sm" className={reply ? 'size-7 text-[0.65rem]' : undefined} />
      <div className="min-w-0 flex-1">
        <div className="relative w-fit max-w-full rounded-2xl bg-sunken px-3.5 py-2.5">
          <p className="text-sm">
            {comment.author?.username ? (
              <Link to={`/u/${comment.author.username}`} className="font-medium hover:underline">{name}</Link>
            ) : (
              <span className="font-medium">{name}</span>
            )}
          </p>
          {comment.body && <p className="mt-0.5 whitespace-pre-line break-words text-[0.95rem]">{comment.body}</p>}
          {imageUrl && (
            <button type="button" onClick={() => setZoom(true)} className="mt-2 block" aria-label="Ver imagen">
              <img src={imageUrl} alt="Imagen del comentario" loading="lazy" className="max-h-64 rounded-lg object-cover" />
            </button>
          )}
          {count > 0 && (
            <button
              type="button"
              onClick={() => setShowLikers(true)}
              aria-label={`Ver a quién le gusta (${count})`}
              className="absolute -bottom-2.5 -right-2 inline-flex items-center gap-1 rounded-full border border-line bg-surface py-0.5 pl-1 pr-2 text-xs text-ink-soft shadow-soft"
            >
              <span className="grid size-4 place-items-center rounded-full bg-danger text-white"><Heart className="size-2.5 fill-current" aria-hidden /></span>
              {count}
            </button>
          )}
        </div>
        {zoom && imageUrl && <ImageViewer images={[imageUrl]} index={0} onClose={() => setZoom(false)} name="imagen-comentario" />}
        <div className="mt-1 flex items-center gap-3 pl-3 text-xs font-medium text-ink-soft">
          <span className="font-normal">{timeAgo(comment.created_at)}</span>
          <button type="button" onClick={() => onLike(!liked)} aria-pressed={liked} className={cn('min-h-8 transition hover:text-ink', liked && 'text-danger hover:text-danger')}>
            {liked ? 'Te gusta' : 'Me gusta'}
          </button>
          <button type="button" onClick={onReply} className="min-h-8 transition hover:text-ink">Responder</button>
          {canDelete && (
            <button type="button" aria-label="Eliminar comentario" onClick={onDelete} className="grid size-8 place-items-center rounded-full hover:bg-danger-soft hover:text-danger">
              <Trash2 className="size-3.5" aria-hidden />
            </button>
          )}
        </div>
      </div>
      <LikersDialog open={showLikers} onClose={() => setShowLikers(false)} total={count} likers={[...comment.likes].reverse()} userId={userId} />
    </li>
  )
}

export function Comments({ postId, userId, isStaff }: { postId: string; userId: string; isStaff: boolean }) {
  const { profile } = useAuth()
  const comments = useComments(postId, true)
  const add = useAddComment(userId, postId)
  const remove = useDeleteComment(postId)
  const like = useCommentLike(postId, { id: userId, full_name: profile?.full_name ?? '', username: profile?.username ?? null, avatar_path: profile?.avatar_path ?? null })
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const [body, setBody] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const preview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image])

  return (
    <div className="space-y-3 border-t border-line pt-4">
      {comments.isLoading && <Spinner />}
      {comments.isError && <Alert tone="error">No se pudieron cargar los comentarios.</Alert>}
      <ul className="space-y-4">
        {(comments.data ?? []).filter((c) => !c.parent_id).map((c) => {
          const replies = (comments.data ?? []).filter((r) => r.parent_id === c.id)
          const rowProps = (x: PostComment) => ({
            comment: x,
            userId,
            canDelete: isStaff || x.author_id === userId,
            onDelete: () => remove.mutate({ id: x.id, image_path: x.image_path }),
            onLike: (liked: boolean) => like.mutate({ commentId: x.id, liked }),
            onReply: () => {
              const name = firstName(x.author?.full_name ?? 'Integrante')
              setReplyTo({ id: x.id, name })
              setBody((b) => (b.trim() ? b : x.author_id === userId ? '' : `@${name} `))
              window.setTimeout(() => input.current?.focus(), 0)
            },
          })
          return (
            <li key={c.id} className="space-y-3">
              <ul><CommentRow {...rowProps(c)} /></ul>
              {replies.length > 0 && (
                <ul className="ml-10 space-y-3 border-l-2 border-line/70 pl-3">
                  {replies.map((r) => <CommentRow key={r.id} {...rowProps(r)} reply />)}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
      {replyTo && (
        <div className="flex items-center gap-2 text-sm text-ink-soft">
          <span>Respondiendo a <strong className="text-ink">{replyTo.name}</strong></span>
          <button type="button" aria-label="Cancelar respuesta" onClick={() => { setReplyTo(null); setBody((b) => b.replace(/^@\S+\s/, '')) }} className="grid size-7 place-items-center rounded-full hover:bg-sunken">
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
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
          if (body.trim() || image) add.mutate({ body: body.trim(), image, parentId: replyTo?.id ?? null }, { onSuccess: () => { setBody(''); setImage(null); setReplyTo(null) } })
        }}
      >
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { setImage(e.target.files?.[0] ?? null); e.target.value = '' }} />
        <button type="button" aria-label="Adjuntar imagen" onClick={() => file.current?.click()} className="grid size-11 shrink-0 place-items-center rounded-full border border-line hover:bg-sunken max-lg:size-12">
          <ImagePlus className="size-5" aria-hidden />
        </button>
        <input
          ref={input}
          aria-label={replyTo ? `Responde a ${replyTo.name}` : 'Escribe un comentario'}
          placeholder={replyTo ? `Responde a ${replyTo.name}` : 'Escribe un comentario'}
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
