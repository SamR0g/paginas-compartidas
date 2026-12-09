import { useAuth } from '@/app/providers/AuthProvider'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { ActivityTabs } from '@/features/club/components/ActivityTabs'
import { NewPollForm } from '@/features/club/components/NewPollForm'
import { PollCard } from '@/features/club/components/PollCard'
import { useMyVotes, usePolls } from '@/features/club/hooks'
import { pollState } from '@/features/club/logic'

/** Premios literarios: votaciones marcadas como premio. Votar es secreto; al cerrar se ve el ganador. */
export function AwardsPage() {
  const { profile } = useAuth()
  const polls = usePolls()
  const votes = useMyVotes(profile?.id ?? '')
  if (!profile) return null
  const canManage = profile.role === 'admin' || profile.role === 'moderator'
  const awards = (polls.data ?? []).filter((p) => p.is_award)
  const open = awards.filter((p) => pollState(p) !== 'closed')
  const closed = awards.filter((p) => pollState(p) === 'closed')
  const card = (p: (typeof awards)[number]) => <PollCard key={p.id} poll={p} userId={profile.id} myVote={votes.data?.[p.id]} canManage={canManage} />

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Club</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Premios literarios</h1>
        <p className="mt-2 text-ink-soft">El club nomina y vota. El ganador se corona al cerrar la votación.</p>
      </header>
      <ActivityTabs />
      {canManage && <NewPollForm userId={profile.id} award />}
      {polls.isLoading ? <Spinner /> : polls.isError ? <ErrorState onRetry={() => polls.refetch()} /> : awards.length === 0 ? (
        <EmptyState title="Aún no hay premios" description={canManage ? 'Crea el primero arriba: nomina libros como opciones.' : 'Cuando haya uno, podrás votar aquí.'} />
      ) : (
        <>
          {open.length > 0 && <section className="space-y-4"><h2 className="text-2xl">En votación</h2>{open.map(card)}</section>}
          {closed.length > 0 && <section className="space-y-4"><h2 className="text-2xl">Salón de la fama</h2>{closed.map(card)}</section>}
        </>
      )}
    </div>
  )
}
