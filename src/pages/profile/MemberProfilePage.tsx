import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { Card } from '@/components/ui/Card'
import { BadgeGrid } from '@/features/gamification/components/BadgeGrid'
import { useBadges } from '@/features/gamification/hooks'
import { ProfileSummary } from '@/features/profile/components/ProfileSummary'
import { useProfileByUsername } from '@/features/profile/hooks'

/** Perfil de otro integrante (solo lectura). */
export function MemberProfilePage() {
  const { username } = useParams()
  const { profile: me } = useAuth()
  const query = useProfileByUsername(username)
  const badges = useBadges(query.data?.id)

  if (query.isLoading) return <div className="grid place-items-center py-20"><Spinner className="size-7" /></div>
  if (query.isError) return <ErrorState onRetry={() => void query.refetch()} />
  if (!query.data || query.data.status !== 'active') {
    return <EmptyState title="No encontramos a esa persona" description="Puede que haya cambiado su nombre de usuario o ya no esté en el club." />
  }
  if (me && query.data.id === me.id) return <Navigate to="/perfil" replace />

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        Volver
      </Link>
      <ProfileSummary profile={query.data} />
      <Card className="space-y-4">
        <h2 className="text-2xl">Insignias</h2>
        <BadgeGrid earned={new Set((badges.data ?? []).map((b) => b.badge_key))} showLocked={false} />
      </Card>
    </div>
  )
}
