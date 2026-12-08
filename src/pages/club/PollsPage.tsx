import { useAuth } from '@/app/providers/AuthProvider'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { ActivityTabs } from '@/features/club/components/ActivityTabs'
import { NewPollForm } from '@/features/club/components/NewPollForm'
import { PollCard } from '@/features/club/components/PollCard'
import { useMyVotes, usePolls } from '@/features/club/hooks'
import { pollState } from '@/features/club/logic'

export function PollsPage() {
  const { profile } = useAuth()
  const polls = usePolls()
  const votes = useMyVotes(profile?.id ?? '')
  if (!profile) return null
  const canManage = profile.role === 'admin' || profile.role === 'moderator'
  const all = polls.data ?? []
  const open = all.filter((p) => pollState(p) !== 'closed')
  const closed = all.filter((p) => pollState(p) === 'closed')

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Club</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Votaciones</h1>
      </header>
      <ActivityTabs />
      {canManage && <NewPollForm userId={profile.id} />}
      {polls.isLoading ? (
        <Spinner />
      ) : polls.isError ? (
        <ErrorState onRetry={() => polls.refetch()} />
      ) : (
        <>
          <section aria-labelledby="abiertas" className="space-y-4">
            <h2 id="abiertas" className="text-2xl">Abiertas</h2>
            {open.length === 0 ? (
              <EmptyState title="No hay votaciones abiertas" description={canManage ? 'Crea una arriba para elegir la próxima lectura.' : 'Cuando haya una nueva te avisamos.'} />
            ) : (
              open.map((p) => <PollCard key={p.id} poll={p} userId={profile.id} myVote={votes.data?.[p.id]} canManage={canManage} />)
            )}
          </section>
          {closed.length > 0 && (
            <section aria-labelledby="historial" className="space-y-4">
              <h2 id="historial" className="text-2xl">Historial</h2>
              {closed.map((p) => <PollCard key={p.id} poll={p} userId={profile.id} myVote={votes.data?.[p.id]} canManage={canManage} />)}
            </section>
          )}
        </>
      )}
    </div>
  )
}
