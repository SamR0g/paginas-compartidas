import { Link } from 'react-router-dom'
import { useAuth } from '@/app/providers/AuthProvider'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { ReadingCalendar } from '@/features/gamification/components/ReadingCalendar'
import { BadgeGrid } from '@/features/gamification/components/BadgeGrid'
import { useBadges, useProgressDays, useStamps } from '@/features/gamification/hooks'
import { BADGES } from '@/features/gamification/badges'
import { currentStreak } from '@/features/gamification/logic'
import { BookCover } from '@/features/library/components/BookCover'
import { formatDateOnly, todayISO } from '@/utils/format'
import type { BadgeKey } from '@/types'

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-card border border-line bg-surface p-4 text-center shadow-soft">
      <p className="font-serif text-3xl">{value}</p>
      <p className="text-sm text-ink-soft">{label}</p>
    </div>
  )
}

/** Pasaporte de lectura: tus sellos (libros terminados), insignias y racha. Es solo tuyo, salvo las insignias. */
export function PassportPage() {
  const { profile } = useAuth()
  const stamps = useStamps(profile?.id ?? '')
  const badges = useBadges(profile?.id)
  const days = useProgressDays(profile?.id ?? '')
  if (!profile) return null

  const list = stamps.data ?? []
  const pages = list.reduce((sum, s) => sum + (s.book.page_count ?? 0), 0)
  const streak = currentStreak(days.data ?? [], todayISO())
  const earned = new Set((badges.data ?? []).map((b) => b.badge_key as BadgeKey))

  return (
    <div className="space-y-10">
      <header>
        <p className="eyebrow">Pasaporte</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Tu pasaporte de lectura</h1>
      </header>

      <div className="grid grid-cols-3 gap-3">
        <Stat value={list.length} label={list.length === 1 ? 'libro leído' : 'libros leídos'} />
        <Stat value={pages.toLocaleString('es-MX')} label="páginas" />
        <Stat value={streak} label={streak === 1 ? 'día de racha' : 'días de racha'} />
      </div>

      <Card className="space-y-4">
        <h2 className="text-2xl">Calendario de lectura</h2>
        <ReadingCalendar userId={profile.id} stamps={list} streak={streak} />
      </Card>

      <section aria-labelledby="sellos" className="space-y-4">
        <h2 id="sellos" className="text-2xl">Sellos</h2>
        {stamps.isLoading ? (
          <Spinner />
        ) : list.length === 0 ? (
          <EmptyState title="Tu pasaporte está en blanco" description="Cada libro que marques como leído deja un sello aquí." />
        ) : (
          <ul className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5">
            {list.map((s) => (
              <li key={s.book.id}>
                <Link to={`/libros/${s.book.id}`} className="block space-y-1.5">
                  <BookCover title={s.book.title} url={s.book.cover_url} />
                  <span className="block text-center text-xs text-ink-soft">{s.finished_at ? formatDateOnly(s.finished_at) : 'Leído'}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Card className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-2xl">Insignias</h2>
          <p className="text-sm text-ink-soft">{earned.size} de {BADGES.length}</p>
        </div>
        <BadgeGrid earned={earned} />
      </Card>
    </div>
  )
}
