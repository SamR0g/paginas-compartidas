import { PhotoStrip } from '@/features/club/components/PhotoStrip'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EyeOff, Heart, MessageCircle, Pencil, Star, Trash2 } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useAvatarUrl } from '@/features/profile/hooks'
import { useDeletePost, useToggleLike } from '../hooks'
import { Comments } from './Comments'
import { LikesSummary } from './LikesSummary'
import { PostImages } from './PostImages'
import { EditPostForm } from './EditPostForm'
import { spoilerState, type MyBookProgress } from '../spoilers'
import { CATEGORY_LABELS } from '@/types'
import { cn } from '@/utils/cn'
import { timeAgo } from '@/utils/format'
import type { Post } from '@/types'

export function PostCard({ post, userId, isStaff, mine }: { post: Post; userId: string; isStaff: boolean; mine?: MyBookProgress }) {
  const [showComments, setShowComments] = useState(false)
  const spoiler = spoilerState(post, userId, mine)
  const [revealed, setRevealed] = useState(false)
  const showText = !spoiler.hidden || revealed
  const [confirm, setConfirm] = useState(false)
  const [editing, setEditing] = useState(false)
  const like = useToggleLike(userId)
  const remove = useDeletePost()
  const avatar = useAvatarUrl(post.author?.avatar_path)
  const name = post.author?.full_name ?? 'Integrante'
  const isAuthor = post.author_id === userId
  const canDelete = isStaff || isAuthor
  const edited = new Date(post.updated_at).getTime() - new Date(post.created_at).getTime() > 60_000

  return (
    <article className="min-w-0 space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft">
      <header className="flex items-start gap-3">
        <Avatar name={name} url={avatar} size="md" />
        <div className="min-w-0 flex-1">
          <p className="leading-tight">
            {post.author?.username ? (
              <Link to={`/u/${post.author.username}`} className="font-medium hover:underline">{name}</Link>
            ) : (
              <span className="font-medium">{name}</span>
            )}
          </p>
          <p className="text-sm text-ink-soft">{timeAgo(post.created_at)}{edited && ' · editado'}</p>
        </div>
        {post.kind === 'review' && <Badge tone="bronze">Reseña</Badge>}
        {isAuthor && !editing && !post.meeting_id && (
          <button type="button" aria-label="Editar publicación" onClick={() => setEditing(true)} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-ink">
            <Pencil className="size-4" aria-hidden />
          </button>
        )}
        {canDelete && (
          <button type="button" aria-label="Eliminar publicación" onClick={() => setConfirm(true)} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-danger-soft hover:text-danger">
            <Trash2 className="size-4" aria-hidden />
          </button>
        )}
      </header>

      {post.category !== 'general' && <Badge tone="neutral">{CATEGORY_LABELS[post.category]}</Badge>}

      {post.book && (
        <Link to={`/libros/${post.book.id}`} className="inline-flex max-w-full items-center gap-2 rounded-full bg-sunken px-3.5 py-1.5 text-sm hover:bg-line">
          <span className="truncate">{post.book.title}</span>
        </Link>
      )}

      {post.rating && (
        <div className="flex gap-0.5" role="img" aria-label={`Calificación: ${post.rating} de 5`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} className={cn('size-4', post.rating! >= n ? 'fill-bronze text-bronze' : 'text-line')} aria-hidden />
          ))}
        </div>
      )}

      {editing && !post.meeting_id ? (
        <EditPostForm post={post} onDone={() => setEditing(false)} />
      ) : (
        <>
      {showText ? (
        post.body.trim() && <p className="whitespace-pre-line break-words text-[0.98rem] leading-relaxed">{post.body}</p>
      ) : (
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-bronze/50 bg-bronze-soft px-4 text-sm font-medium"
        >
          <EyeOff className="size-4 shrink-0" aria-hidden /> <span>{spoiler.hidden ? spoiler.reason : ''} · toca para ver</span>
        </button>
      )}

        </>
      )}
      {showText && post.image_paths.length > 0 && <PostImages paths={post.image_paths} />}
      {post.meeting_id && <PhotoStrip meetingId={post.meeting_id} authorId={post.author_id} />}

      <LikesSummary postId={post.id} total={post.like_count} userId={userId} likedByMe={post.liked_by_me} />

      <footer className="flex items-center gap-2">
        <button
          type="button"
          aria-pressed={post.liked_by_me}
          aria-label={post.liked_by_me ? 'Quitar me gusta' : 'Me gusta'}
          onClick={() => like.mutate({ postId: post.id, like: !post.liked_by_me })}
          className={cn('inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm transition hover:bg-sunken', post.liked_by_me && 'text-danger')}
        >
          <Heart className={cn('size-4', post.liked_by_me && 'fill-current')} aria-hidden /> {post.like_count}
        </button>
        <button
          type="button"
          aria-expanded={showComments}
          onClick={() => setShowComments((v) => !v)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm transition hover:bg-sunken"
        >
          <MessageCircle className="size-4" aria-hidden /> {post.comment_count}
        </button>
        {isAuthor && !editing && !post.meeting_id && (
          <button type="button" onClick={() => setEditing(true)} className="ml-auto inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm text-ink-soft transition hover:bg-sunken hover:text-ink">
            <Pencil className="size-4" aria-hidden /> Editar
          </button>
        )}
      </footer>

      {showComments && <Comments postId={post.id} userId={userId} isStaff={isStaff} />}

      <ConfirmDialog
        open={confirm}
        title="¿Eliminar esta publicación?"
        description="Se borra para todo el club junto con sus comentarios. No se puede deshacer."
        confirmLabel="Eliminar"
        tone="danger"
        loading={remove.isPending}
        onCancel={() => setConfirm(false)}
        onConfirm={() => remove.mutate({ id: post.id, image_paths: post.image_paths }, { onSettled: () => setConfirm(false) })}
      />
    </article>
  )
}
