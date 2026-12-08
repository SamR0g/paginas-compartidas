import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { useAvatarUrl } from '@/features/profile/hooks'
import { useAddComment, useComments, useDeleteComment } from '../hooks'
import { timeAgo } from '@/utils/format'
import type { PostComment } from '@/types'

function CommentRow({ comment, canDelete, onDelete }: { comment: PostComment; canDelete: boolean; onDelete: () => void }) {
  const url = useAvatarUrl(comment.author?.avatar_path)
  const name = comment.author?.full_name ?? 'Integrante'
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
        <p className="mt-0.5 whitespace-pre-line break-words text-[0.95rem]">{comment.body}</p>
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

  return (
    <div className="space-y-3 border-t border-line pt-4">
      {comments.isLoading && <Spinner />}
      {comments.isError && <Alert tone="error">No se pudieron cargar los comentarios.</Alert>}
      <ul className="space-y-3">
        {comments.data?.map((c) => (
          <CommentRow key={c.id} comment={c} canDelete={isStaff || c.author_id === userId} onDelete={() => remove.mutate(c.id)} />
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (body.trim()) add.mutate(body.trim(), { onSuccess: () => setBody('') })
        }}
      >
        <input
          aria-label="Escribe un comentario"
          placeholder="Escribe un comentario"
          maxLength={1000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="min-h-11 flex-1 rounded-full border border-line bg-surface px-4 focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30"
        />
        <Button type="submit" size="sm" loading={add.isPending} disabled={!body.trim()}>
          Enviar
        </Button>
      </form>
      {(add.isError || remove.isError) && <Alert tone="error">No se pudo completar la acción.</Alert>}
    </div>
  )
}
