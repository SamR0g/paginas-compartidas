import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import { LogOut } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { Avatar } from '@/components/ui/Avatar'
import { Brand } from '@/components/ui/Brand'
import { ThemeToggle } from '@/components/navigation/ThemeToggle'
import { isItemActive, navItemsFor } from '@/components/navigation/nav-items'
import { OfflineBanner } from '@/components/feedback/OfflineBanner'
import { NotificationBell } from '@/features/notifications/components/NotificationBell'
import { useAvatarUrl } from '@/features/profile/hooks'
import { cn } from '@/utils/cn'

export function AppLayout() {
  const { profile, signOut } = useAuth()
  const location = useLocation()
  const avatarUrl = useAvatarUrl(profile?.avatar_path)
  if (!profile) return null
  const items = navItemsFor(profile.role)

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <OfflineBanner />

      {/* Barra lateral (escritorio) */}
      <aside className="hidden border-r border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:p-6">
        <Brand />
        <nav aria-label="Principal" className="mt-10 flex flex-1 flex-col gap-1">
          {items.map((item) => {
            const { to, label, icon: Icon, end } = item
            const active = isItemActive(item, location.pathname)
            return (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={() =>
                cn(
                  'flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-[0.95rem] font-medium transition',
                  active ? 'bg-forest-soft text-forest' : 'text-ink-soft hover:bg-sunken hover:text-ink',
                )
              }
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </NavLink>
            )
          })}
        </nav>
        <div className="space-y-3 border-t border-line pt-4">
          <div className="flex items-center gap-3">
            <Avatar name={profile.full_name} url={avatarUrl} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{profile.full_name}</p>
              {profile.username && <p className="truncate text-xs text-ink-soft">@{profile.username}</p>}
            </div>
            <NotificationBell />
            <ThemeToggle />
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 text-sm text-ink-soft transition hover:bg-sunken hover:text-ink"
          >
            <LogOut className="size-5" aria-hidden />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="min-w-0 pb-24 lg:pb-0">
        {/* Barra superior (móvil) */}
        <header className="pt-safe sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/90 px-4 backdrop-blur lg:hidden">
          <Brand className="py-3 [&_span]:text-lg" />
          <div className="flex items-center">
            <NotificationBell />
            <ThemeToggle />
          </div>
        </header>

        <main className={cn('mx-auto w-full px-4 py-8 sm:px-8 lg:py-12', location.pathname === '/' || location.pathname === '/chimenea' ? 'max-w-6xl' : 'max-w-4xl')}>
          <motion.div key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: 'easeOut' }}>
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Barra inferior (móvil) */}
      <nav
        aria-label="Principal"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg items-stretch justify-between gap-1 px-2 pt-1.5">
          {items.map((item) => {
            const { to, label, short, icon: Icon, end } = item
            const active = isItemActive(item, location.pathname)
            return (
              <li key={to} className="min-w-0 flex-1">
                <NavLink
                  to={to}
                  end={end}
                  aria-label={label}
                  className="flex min-h-[3.75rem] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-[0.72rem] font-medium leading-none transition active:scale-95"
                >
                  <span className={cn('grid h-8 w-14 place-items-center rounded-full transition-colors', active ? 'bg-forest-soft text-forest' : 'text-ink-soft')}>
                    <Icon className="size-[1.4rem]" aria-hidden />
                  </span>
                  <span className={cn('max-w-full truncate', active ? 'text-forest' : 'text-ink-soft')}>{short ?? label}</span>
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
