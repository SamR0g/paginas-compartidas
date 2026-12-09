import { NavLink } from 'react-router-dom'
import { cn } from '@/utils/cn'

const TABS = [
  { to: '/reuniones', label: 'Reuniones' },
  { to: '/votaciones', label: 'Votaciones' },
  { to: '/retos', label: 'Retos' },
  { to: '/estadisticas', label: 'Datos' },
]

/** Pestañas compartidas por las páginas de actividades del club. */
export function ActivityTabs() {
  return (
    <nav aria-label="Actividades del club" className="flex gap-1 rounded-full bg-sunken p-1">
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          className={({ isActive }) =>
            cn('flex min-h-10 flex-1 items-center justify-center rounded-full px-3 text-sm font-medium transition', isActive ? 'bg-surface shadow-soft' : 'text-ink-soft')
          }
        >
          {t.label}
        </NavLink>
      ))}
    </nav>
  )
}
