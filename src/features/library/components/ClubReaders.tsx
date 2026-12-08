import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { useAvatarUrl } from '@/features/profile/hooks'
import { useClubProgress } from '../hooks'
import { progressPercent } from '../progress'
import { ProgressBar } from './ProgressBar'
import { STATUS_LABELS } from '@/types'
import type { ClubReader } from '../api'

function Reader({ reader, pageCount }: { reader: ClubReader; pageCount: number | null }) {
  const url = useAvatarUrl(reader.avatar_path)
  const percent = progressPercent(reader.current_page, pageCount)
  const name = reader.username ? (
    <Link to={`/u/${reader.username}`} className="font-medium underline-offset-4 hover:underline">
      {reader.full_name}
    </Link>
  ) : (
    <span className="font-medium">{reader.full_name}</span>
  )
  return (
    <li className="flex items-center gap-3">
      <Avatar name={reader.full_name} url={url} size="sm" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm">
          {name} <span className="text-ink-soft">· {STATUS_LABELS[reader.status]}</span>
        </p>
        {percent !== null && reader.status !== 'want_to_read' ? (
          <ProgressBar percent={percent} label={`Avance de ${reader.full_name}`} />
        ) : reader.current_page ? (
          <p className="text-xs text-ink-soft">Página {reader.current_page}</p>
        ) : null}
      </div>
    </li>
  )
}

/** Quiénes del club comparten su avance en este libro (los demás permanecen privados). */
export function ClubReaders({ bookId, pageCount }: { bookId: string; pageCount: number | null }) {
  const readers = useClubProgress(bookId)
  if (readers.isLoading || readers.isError) return null
  if (!readers.data?.length) {
    return <p className="text-sm text-ink-soft">Nadie del club ha compartido su avance en este libro todavía.</p>
  }
  return (
    <ul className="space-y-4">
      {readers.data.map((reader) => (
        <Reader key={reader.user_id} reader={reader} pageCount={pageCount} />
      ))}
    </ul>
  )
}
