import { Lock } from 'lucide-react'
import { BADGES, RARITY_LABELS } from '../badges'
import { cn } from '@/utils/cn'
import type { BadgeKey } from '@/types'

/** Insignias: ganadas en color; las pendientes, atenuadas (con su pista para conseguirlas). */
export function BadgeGrid({ earned, showLocked = true }: { earned: Set<BadgeKey>; showLocked?: boolean }) {
  const list = showLocked ? BADGES : BADGES.filter((b) => earned.has(b.key))
  if (list.length === 0) return <p className="text-sm text-ink-soft">Aún no tiene insignias.</p>
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {list.map(({ key, label, description, icon: Icon, rarity }) => {
        const has = earned.has(key)
        return (
          <li key={key} className={cn('flex flex-col items-center gap-2 rounded-card border p-4 text-center', has ? (rarity === 'epic' ? 'border-forest bg-forest-soft' : 'border-bronze/40 bg-bronze-soft') : 'border-line bg-sunken opacity-70')}>
            <span className={cn('grid size-12 place-items-center rounded-full', has ? (rarity === 'epic' ? 'bg-forest text-forest-ink' : 'bg-bronze text-forest-ink') : 'bg-line text-ink-soft')}>
              {has ? <Icon className="size-6" aria-hidden /> : <Lock className="size-5" aria-hidden />}
            </span>
            <span className="text-sm font-medium">{label}</span>
            <span className="text-xs text-ink-soft">{description}</span>
            <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-ink-soft">{RARITY_LABELS[rarity]}</span>
            <span className="sr-only">{has ? 'Conseguida' : 'Pendiente'}</span>
          </li>
        )
      })}
    </ul>
  )
}
