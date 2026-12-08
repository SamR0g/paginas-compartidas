import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ROLE_LABELS, type Profile } from '@/types'
import { formatLongDate } from '@/utils/format'
import { useAvatarUrl } from '../hooks'

/** Vista de lectura de un perfil (propio o de otro integrante). */
export function ProfileSummary({ profile }: { profile: Profile }) {
  const avatarUrl = useAvatarUrl(profile.avatar_path)
  const favorites = [
    { label: 'Autor favorito', value: profile.favorite_author },
    { label: 'Libro favorito', value: profile.favorite_book_title },
  ].filter((f) => f.value)

  return (
    <Card className="space-y-6">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <Avatar name={profile.full_name} url={avatarUrl} size="xl" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-3xl">{profile.full_name}</h2>
            {profile.role !== 'member' && <Badge tone="bronze">{ROLE_LABELS[profile.role]}</Badge>}
          </div>
          {profile.username && <p className="text-ink-soft">@{profile.username}</p>}
          <p className="mt-1 text-sm text-ink-soft">En el club desde el {formatLongDate(profile.joined_at)}</p>
        </div>
      </div>

      {profile.bio && <p className="whitespace-pre-line leading-relaxed">{profile.bio}</p>}

      {favorites.length > 0 && (
        <dl className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
          {favorites.map((f) => (
            <div key={f.label}>
              <dt className="eyebrow">{f.label}</dt>
              <dd className="mt-1 font-serif text-lg">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  )
}
