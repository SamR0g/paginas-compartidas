import { useState } from 'react'
import { Check, Pencil, Trash2, Trophy } from 'lucide-react'
import { ShareButton } from '@/components/ui/ShareButton'
import { pollMessage } from '@/utils/share'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { BookCover } from '@/features/library/components/BookCover'
import { EditPollForm } from './EditPollForm'
import { useDeletePoll, usePollResults, useVote } from '../hooks'
import { pollState, votePercent } from '../logic'
import { cn } from '@/utils/cn'
import { formatDateTime } from '@/utils/format'
import type { Poll } from '@/types'

const STATE_LABEL = { upcoming: 'Próximamente', open: 'Abierta', closed: 'Cerrada' } as const

export function PollCard({ poll, userId, myVote, canManage }: { poll: Poll; userId: string; myVote: string | undefined; canManage: boolean }) {
  const state = pollState(poll)
  const results = usePollResults(poll.id)
  const vote = useVote(userId, poll.id)
  const remove = useDeletePoll()
  const [confirm, setConfirm] = useState(false)
  const [editing, setEditing] = useState(false)
  const total = Object.values(results.data ?? {}).reduce((a, b) => a + b, 0)
  // Los resultados se muestran tras votar o al cerrar, para no inclinar el voto de quien aún no decide.
  const showResults = state === 'closed' || myVote !== undefined
  const maxVotes = Math.max(0, ...Object.values(results.data ?? {}))

  if (editing) return <EditPollForm poll={poll} onDone={() => setEditing(false)} />

  return (
    <article className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft">
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-2 text-xl">{poll.is_award && <Trophy className="size-5 shrink-0 text-bronze" aria-label="Premio literario" />}{poll.title}</h3>
          <p className="text-sm text-ink-soft">
            {state === 'closed' ? 'Cerró' : 'Cierra'} el {formatDateTime(poll.closes_at)}
          </p>
        </div>
        <Badge tone={state === 'open' ? 'forest' : 'neutral'}>{STATE_LABEL[state]}</Badge>
        {canManage && (
          <button type="button" aria-label="Editar votación" onClick={() => setEditing(true)} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sunken">
            <Pencil className="size-4" aria-hidden />
          </button>
        )}
        {canManage && (
          <button type="button" aria-label="Eliminar votación" onClick={() => setConfirm(true)} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-danger-soft hover:text-danger">
            <Trash2 className="size-4" aria-hidden />
          </button>
        )}
      </header>
      {poll.description && <p className="text-[0.95rem]">{poll.description}</p>}

      <ul className="space-y-2.5">
        {poll.options.map((o) => {
          const votes = results.data?.[o.id] ?? 0
          const percent = votePercent(votes, total)
          const mine = myVote === o.id
          const isWinner = state === 'closed' && votes > 0 && votes === maxVotes
          return (
            <li key={o.id}>
              <button
                type="button"
                disabled={state !== 'open' || vote.isPending || mine}
                aria-pressed={mine}
                onClick={() => vote.mutate({ optionId: o.id, hadVote: myVote !== undefined })}
                className={cn(
                  'relative flex min-h-14 w-full items-center gap-3 overflow-hidden rounded-xl border px-3 py-2 text-left transition',
                  mine ? 'border-forest' : 'border-line',
                  state === 'open' && !mine && 'hover:bg-sunken',
                )}
              >
                {showResults && <span aria-hidden className="absolute inset-y-0 left-0 bg-forest-soft transition-[width] duration-500" style={{ width: `${percent}%` }} />}
                {o.book && <BookCover title={o.book.title} url={o.book.cover_url} className="relative w-9 shrink-0" />}
                <span className="relative min-w-0 flex-1">
                  <span className={cn('block text-[0.95rem]', isWinner && 'font-semibold')}>{o.label}</span>
                </span>
                {mine && <Check className="relative size-4 text-forest" aria-label="Tu voto" />}
                {showResults && <span className="relative text-sm tabular-nums text-ink-soft">{votes} · {percent}%</span>}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="text-sm text-ink-soft">
        {state === 'open' ? (myVote ? 'Ya votaste. Puedes cambiar tu voto mientras siga abierta.' : 'Elige una opción para votar.') : `${total} ${total === 1 ? 'voto' : 'votos'}`}
        {showResults && state === 'open' && ` · ${total} ${total === 1 ? 'voto' : 'votos'}`}
      </p>
      {state !== 'closed' && <ShareButton text={pollMessage(poll)} />}
      {vote.isError && <Alert tone="error">No se pudo registrar tu voto. Puede que la votación ya haya cerrado.</Alert>}

      <ConfirmDialog
        open={confirm}
        title="¿Eliminar esta votación?"
        description="Se borra para todo el club junto con los votos. No se puede deshacer."
        confirmLabel="Eliminar"
        tone="danger"
        loading={remove.isPending}
        onCancel={() => setConfirm(false)}
        onConfirm={() => remove.mutate(poll.id, { onSettled: () => setConfirm(false) })}
      />
    </article>
  )
}
