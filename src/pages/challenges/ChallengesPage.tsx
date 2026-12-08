import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { ActivityTabs } from '@/features/club/components/ActivityTabs'
import { ChallengeCard } from '@/features/gamification/components/ChallengeCard'
import { NewChallengeForm } from '@/features/gamification/components/NewChallengeForm'
import { useChallenges, useMyChallengeIds } from '@/features/gamification/hooks'

export function ChallengesPage() {
  const { profile } = useAuth()
  const challenges = useChallenges()
  const mine = useMyChallengeIds(profile?.id ?? '')
  if (!profile) return null
  const canManage = profile.role === 'admin' || profile.role === 'moderator'
  const joined = new Set(mine.data ?? [])

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Club</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Retos para leer más, juntos</h1>
        <p className="mt-3 max-w-xl text-ink-soft">Súmate a un reto y mira cómo avanza el club. Tus insignias y sellos viven en tu pasaporte.</p>
      </header>

      <ActivityTabs />

      <Link to="/pasaporte" className="group flex min-h-14 items-center justify-between rounded-card border border-line bg-surface px-6 shadow-soft transition hover:shadow-lift">
        <span>
          <span className="block font-medium">Mi pasaporte de lectura</span>
          <span className="block text-sm text-ink-soft">Sellos, insignias y tu racha</span>
        </span>
        <ArrowRight className="size-5 text-bronze transition group-hover:translate-x-1" aria-hidden />
      </Link>

      {canManage && <NewChallengeForm userId={profile.id} />}

      {challenges.isLoading ? (
        <Spinner />
      ) : challenges.isError ? (
        <ErrorState onRetry={() => challenges.refetch()} />
      ) : challenges.data?.length === 0 ? (
        <EmptyState title="Aún no hay retos" description={canManage ? 'Crea el primero arriba.' : 'Pronto se publicará el primero.'} />
      ) : (
        <div className="space-y-4">
          {challenges.data?.map((c) => (
            <ChallengeCard key={c.id} challenge={c} userId={profile.id} joined={joined.has(c.id)} canManage={canManage} />
          ))}
        </div>
      )}
    </div>
  )
}
