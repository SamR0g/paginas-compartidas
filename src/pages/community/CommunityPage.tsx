import { useState } from 'react'
import { useAuth } from '@/app/providers/AuthProvider'
import { Composer } from '@/features/community/components/Composer'
import { Feed } from '@/features/community/components/Feed'
import { PhotosFeed } from '@/features/club/components/PhotosFeed'
import { cn } from '@/utils/cn'

export function CommunityPage() {
  const { profile } = useAuth()
  const [tab, setTab] = useState<'posts' | 'photos'>('posts')
  if (!profile) return null
  const isStaff = profile.role === 'admin' || profile.role === 'moderator'
  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Comunidad</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Lo que leemos juntos</h1>
        <p className="mt-3 max-w-xl text-ink-soft">Comparte lo que piensas, reseña un libro y comenta con el club. Marca los spoilers para cuidar a quien no ha llegado ahí.</p>
      </header>
      <div className="flex gap-1 rounded-full bg-sunken p-1 text-sm" role="group" aria-label="Sección">
        {([['posts', 'Publicaciones'], ['photos', 'Fotos de reuniones']] as const).map(([k, label]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={cn('min-h-10 flex-1 rounded-full px-4 font-medium transition', tab === k ? 'bg-surface shadow-soft' : 'text-ink-soft')}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'posts' ? (
        <>
          <Composer userId={profile.id} />
          <Feed userId={profile.id} isStaff={isStaff} />
        </>
      ) : (
        <PhotosFeed userId={profile.id} isStaff={isStaff} />
      )}
    </div>
  )
}
