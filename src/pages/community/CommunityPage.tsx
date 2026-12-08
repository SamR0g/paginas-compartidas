import { useAuth } from '@/app/providers/AuthProvider'
import { Composer } from '@/features/community/components/Composer'
import { Feed } from '@/features/community/components/Feed'

export function CommunityPage() {
  const { profile } = useAuth()
  if (!profile) return null
  const isStaff = profile.role === 'admin' || profile.role === 'moderator'
  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Comunidad</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Lo que leemos juntos</h1>
        <p className="mt-3 max-w-xl text-ink-soft">Comparte lo que piensas, reseña un libro y comenta con el club. Marca los spoilers para cuidar a quien no ha llegado ahí.</p>
      </header>
      <Composer userId={profile.id} />
      <Feed userId={profile.id} isStaff={isStaff} />
    </div>
  )
}
