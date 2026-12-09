import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { ShareButton } from '@/components/ui/ShareButton'
import { challengeMessage } from '@/utils/share'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { ProgressBar } from '@/features/library/components/ProgressBar'
import { useAvatarUrl } from '@/features/profile/hooks'
import { NewChallengeForm } from './NewChallengeForm'
import { useChallengeProgress, useDeleteChallenge, useParticipation } from '../hooks'
import { challengeStatus } from '../logic'
import type { ChallengeParticipant } from '../api'
import { formatDateOnly, todayISO } from '@/utils/format'
import type { Challenge } from '@/types'

const STATUS_LABEL = { upcoming: 'Próximamente', active: 'En curso', ended: 'Terminado' } as const

function Row({ p, goal }: { p: ChallengeParticipant; goal: number }) {
  const url = useAvatarUrl(p.avatar_path)
  const done = p.books_read >= goal
  return (
    <li className="flex items-center gap-3">
      <Avatar name={p.full_name} url={url} size="sm" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm">
          <span className="font-medium">{p.full_name}</span>
          <span className="text-ink-soft"> · {p.books_read} de {goal}{done ? ' ✓' : ''}</span>
        </p>
        <ProgressBar percent={Math.min(100, Math.round((p.books_read / goal) * 100))} label={`Avance de ${p.full_name}`} />
      </div>
    </li>
  )
}

export function ChallengeCard({ challenge, userId, joined, canManage }: { challenge: Challenge; userId: string; joined: boolean; canManage: boolean }) {
  const status = challengeStatus(challenge, todayISO())
  const progress = useChallengeProgress(challenge.id)
  const participation = useParticipation(userId, challenge.id)
  const remove = useDeleteChallenge()
  const [confirm, setConfirm] = useState(false)
  const [editing, setEditing] = useState(false)

  if (editing) return <NewChallengeForm userId={userId} edit={challenge} onDone={() => setEditing(false)} />

  return (
    <article className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft">
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-xl">{challenge.title}</h3>
          <p className="text-sm text-ink-soft">
            Leer {challenge.goal_books} {challenge.goal_books === 1 ? 'libro' : 'libros'} · {formatDateOnly(challenge.starts_on)} al {formatDateOnly(challenge.ends_on)}
          </p>
        </div>
        <Badge tone={status === 'active' ? 'forest' : 'neutral'}>{STATUS_LABEL[status]}</Badge>
        {canManage && (
          <button type="button" aria-label="Editar reto" onClick={() => setEditing(true)} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sunken">
            <Pencil className="size-4" aria-hidden />
          </button>
        )}
        {canManage && (
          <button type="button" aria-label="Eliminar reto" onClick={() => setConfirm(true)} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-danger-soft hover:text-danger">
            <Trash2 className="size-4" aria-hidden />
          </button>
        )}
      </header>
      {challenge.description && <p className="text-[0.95rem]">{challenge.description}</p>}

      {status !== 'ended' &&
        (joined ? (
          <Button variant="secondary" size="sm" loading={participation.isPending} onClick={() => participation.mutate(false)}>
            Salir del reto
          </Button>
        ) : (
          <div className="space-y-1.5">
            <Button size="sm" loading={participation.isPending} onClick={() => participation.mutate(true)}>
              Unirme al reto
            </Button>
            <p className="text-xs text-ink-soft">Al unirte, el club verá cuántos libros llevas en este reto (no cuáles).</p>
          </div>
        ))}

      {status !== 'ended' && <ShareButton text={challengeMessage(challenge)} />}

      {progress.data && progress.data.length > 0 && (
        <ul className="space-y-3 border-t border-line pt-4">
          {progress.data.map((p) => (
            <Row key={p.user_id} p={p} goal={challenge.goal_books} />
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={confirm}
        title="¿Eliminar este reto?"
        description="Se borra para todo el club junto con la lista de participantes."
        confirmLabel="Eliminar"
        tone="danger"
        loading={remove.isPending}
        onCancel={() => setConfirm(false)}
        onConfirm={() => remove.mutate(challenge.id, { onSettled: () => setConfirm(false) })}
      />
    </article>
  )
}
