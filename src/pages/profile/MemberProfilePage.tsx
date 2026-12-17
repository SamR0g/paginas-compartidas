import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, PenLine } from 'lucide-react'
import { isWritingSeason } from '@/features/letters/season'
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
      {isWritingSeason() && query.data.username && (
        <Link
          to={`/chimenea?para=${encodeURIComponent(query.data.username)}`}
          className="flex items-center gap-3 rounded-card p-4 text-[#fbf3e4] shadow-soft transition hover:shadow-lift"
          style={{ background: 'linear-gradient(120deg, #173527 0%, #24473a 60%, #5a1d26 100%)' }}
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#e2612f] text-white"><PenLine className="size-5" aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-serif text-lg">Dejarle una carta en su chimenea</span>
            <span className="block text-sm text-[#fbf3e4]/80">La abrirá el 31 de diciembre 🎄</span>
          </span>
        </Link>
      )}
      <Card className="space-y-4">
        <h2 className="text-2xl">Insignias</h2>
        <BadgeGrid earned={new Set((badges.data ?? []).map((b) => b.badge_key))} showLocked={false} />
      </Card>
    </div>
  )
}
