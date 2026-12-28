import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, X } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Spinner } from '@/components/ui/Spinner'
import { useAvatarUrl } from '@/features/profile/hooks'
import { firstName, timeAgo } from '@/utils/format'
import type { PostLiker } from '../api'
import { usePostLikers } from '../hooks'

/** Frase tipo Facebook: "A ti, Sofía y 3 más les gusta". */
export function likesSentence(likers: PostLiker[], total: number, userId: string, likedByMe: boolean): string {
  const others = likers.filter((l) => l.user && l.user.id !== userId).map((l) => firstName(l.user!.full_name))
  const named: string[] = []
  if (likedByMe) named.push('ti')
  for (const n of others) {
    if (named.length >= 2) break
    named.push(n)
  }
  const rest = Math.max(0, total - named.length)
  if (named.length === 0) return `A ${total} ${total === 1 ? 'persona le gusta' : 'personas les gusta'}`
  const verb = total === 1 ? (likedByMe ? 'te gusta' : 'le gusta') : 'les gusta'
  if (total === 1 && likedByMe) return 'Te gusta'
  const list = rest > 0
    ? `${named.join(', ')} y ${rest} más`
    : named.length > 1 ? `${named.slice(0, -1).join(', ')} y ${named[named.length - 1]}` : named[0]!
  return `A ${list} ${verb}`
}

function MiniAvatar({ liker }: { liker: PostLiker }) {
  const url = useAvatarUrl(liker.user?.avatar_path)
  return (
    <Avatar name={liker.user?.full_name ?? '?'} url={url} size="sm" className="size-6 text-[0.6rem]" />
  )
}

function LikerRow({ liker, isMe, onNavigate }: { liker: PostLiker; isMe: boolean; onNavigate: () => void }) {
  const url = useAvatarUrl(liker.user?.avatar_path)
  const name = liker.user?.full_name ?? 'Integrante'
  const inner = (
    <>
      <span className="relative">
        <Avatar name={name} url={url} size="md" />
        <span className="absolute -bottom-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-danger text-white ring-2 ring-surface">
          <Heart className="size-2.5 fill-current" aria-hidden />
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{name}{isMe && <span className="ml-1.5 text-sm font-normal text-ink-soft">(tú)</span>}</span>
        <span className="block truncate text-sm text-ink-soft">{liker.user?.username ? `@${liker.user.username} · ` : ''}{timeAgo(liker.created_at)}</span>
      </span>
    </>
  )
  return (
    <li>
      {liker.user?.username ? (
        <Link to={`/u/${liker.user.username}`} onClick={onNavigate} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-sunken">{inner}</Link>
      ) : (
        <div className="flex items-center gap-3 px-3 py-2.5">{inner}</div>
      )}
    </li>
  )
}

/** Lista completa de quién dio me gusta (publicaciones y comentarios). */
export function LikersDialog({ open, onClose, total, likers, loading = false, error = false, userId }: {
  open: boolean; onClose: () => void; total: number; likers: PostLiker[]; loading?: boolean; error?: boolean; userId: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  const setOpen = (v: boolean) => { if (!v) onClose() }
  const list = likers
  const likersState = { isLoading: loading, isError: error }
  return (
      <dialog
        ref={ref}
        onCancel={(e) => { e.preventDefault(); setOpen(false) }}
        onClick={(e) => { if (e.target === e.currentTarget) setOpen(false) }}
        className="m-auto max-h-[min(80dvh,36rem)] w-[min(92vw,26rem)] overflow-hidden rounded-card border border-line bg-surface p-0 text-ink shadow-lift backdrop:bg-black/50"
      >
        <div className="flex max-h-[min(80dvh,36rem)] flex-col">
          <div className="flex items-center gap-3 border-b border-line px-5 py-4">
            <span className="grid size-8 place-items-center rounded-full bg-danger text-white"><Heart className="size-4 fill-current" aria-hidden /></span>
            <h2 className="flex-1 font-serif text-xl">Les gusta <span className="text-base text-ink-soft">· {total}</span></h2>
            <button type="button" aria-label="Cerrar" onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-full hover:bg-sunken">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
            {likersState.isLoading ? (
              <div className="grid place-items-center py-10"><Spinner /></div>
            ) : likersState.isError ? (
              <p className="px-3 py-8 text-center text-sm text-danger">No se pudo cargar la lista.</p>
            ) : (
              <ul>{list.map((l) => <LikerRow key={l.user?.id ?? l.created_at} liker={l} isMe={l.user?.id === userId} onNavigate={() => setOpen(false)} />)}</ul>
            )}
          </div>
        </div>
      </dialog>
  )
}

/** Avatares y frase de quién dio me gusta; al tocarla se abre la lista completa. */
export function LikesSummary({ postId, total, userId, likedByMe }: { postId: string; total: number; userId: string; likedByMe: boolean }) {
  const [open, setOpen] = useState(false)
  const likers = usePostLikers(postId, total > 0)

  if (total === 0) return null
  const list = likers.data ?? []
  // Primero los demás (tu avatar al final), como en Facebook.
  const faces = [...list.filter((l) => l.user?.id !== userId), ...list.filter((l) => l.user?.id === userId)].slice(0, 3)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="-mx-1 flex min-h-9 max-w-full items-center gap-2 rounded-full px-1 text-left text-sm text-ink-soft transition hover:text-ink"
        aria-label={`Ver a quién le gusta (${total})`}
      >
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-danger text-white">
          <Heart className="size-3 fill-current" aria-hidden />
        </span>
        {faces.length > 0 && (
          <span className="flex shrink-0 -space-x-2">{faces.map((l) => <MiniAvatar key={l.user?.id ?? l.created_at} liker={l} />)}</span>
        )}
        <span className="min-w-0 truncate hover:underline">
          {likers.isLoading ? `${total} me gusta` : likesSentence(list, total, userId, likedByMe)}
        </span>
      </button>

      <LikersDialog open={open} onClose={() => setOpen(false)} total={total} likers={list} loading={likers.isLoading} error={likers.isError} userId={userId} />
    </>
  )
}
