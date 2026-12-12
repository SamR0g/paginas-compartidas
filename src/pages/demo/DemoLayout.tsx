import { NavLink, Outlet } from 'react-router-dom'
import { BookOpen, Home, MessageCircle, Users } from 'lucide-react'
import { Brand } from '@/components/ui/Brand'
import { ThemeToggle } from '@/components/navigation/ThemeToggle'
import { cn } from '@/utils/cn'

const items = [
  { to: '/demo', label: 'Inicio', icon: Home, end: true },
  { to: '/demo/libros', label: 'Biblioteca', icon: BookOpen, end: false },
  { to: '/demo/comunidad', label: 'Comunidad', icon: MessageCircle, end: false },
  { to: '/demo/club', label: 'Club', icon: Users, end: false },
]

const enterLink = 'inline-flex min-h-10 items-center rounded-full bg-forest px-5 text-sm font-medium text-forest-ink transition hover:opacity-90'

/** Modo espectador: recorrido de solo lectura con datos ficticios, sin sesión ni acceso a la base de datos. */
export function DemoLayout() {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="hidden border-r border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:p-6">
        <Brand />
        <nav aria-label="Principal" className="mt-10 flex flex-1 flex-col gap-1">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-[0.95rem] font-medium transition', isActive ? 'bg-forest-soft text-forest' : 'text-ink-soft hover:bg-sunken hover:text-ink')}>
              <Icon className="size-5" aria-hidden /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-3 border-t border-line pt-4">
          <p className="text-sm text-ink-soft">¿Ya eres parte del club?</p>
          <div className="flex items-center gap-3">
            <NavLink to="/entrar" className={enterLink}>Entrar</NavLink>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <div className="min-w-0 pb-24 lg:pb-0">
        <div className="sticky top-0 z-30 border-b border-line bg-bronze-soft/95 px-4 py-2 text-center text-sm backdrop-blur">
          <strong className="font-medium">Modo espectador</strong> · Datos de ejemplo, solo lectura
        </div>
        <header className="flex items-center justify-between px-5 py-3 lg:hidden">
          <Brand />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <NavLink to="/entrar" className={enterLink}>Entrar</NavLink>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-5 py-6 lg:px-10 lg:py-10">
          <Outlet />
          <div className="mt-12 rounded-card border border-line bg-surface p-6 text-center shadow-soft">
            <p className="font-serif text-xl">Esto es solo una muestra</p>
            <p className="mt-1 text-sm text-ink-soft">El club es privado y se entra por invitación. Si quieres ser parte, pídele el enlace a quien lo administra.</p>
          </div>
        </main>
      </div>

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <ul className="mx-auto flex max-w-lg items-stretch justify-between gap-1 px-2 pt-1.5">
          {items.map(({ to, label, icon: Icon, end }) => (
            <li key={to} className="min-w-0 flex-1">
              <NavLink to={to} end={end} className="flex min-h-[3.75rem] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-[0.72rem] font-medium leading-none">
                {({ isActive }) => (
                  <>
                    <span className={cn('grid h-8 w-14 place-items-center rounded-full transition-colors', isActive ? 'bg-forest-soft text-forest' : 'text-ink-soft')}><Icon className="size-[1.4rem]" aria-hidden /></span>
                    <span className={cn('truncate', isActive ? 'text-forest' : 'text-ink-soft')}>{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
