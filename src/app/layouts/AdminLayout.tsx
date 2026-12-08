import { NavLink, Outlet } from 'react-router-dom'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { OfflineBanner } from '@/components/feedback/OfflineBanner'
import { ThemeToggle } from '@/components/navigation/ThemeToggle'
import { cn } from '@/utils/cn'

const TABS = [
  { to: '/admin', label: 'Integrantes', end: true },
  { to: '/admin/invitaciones', label: 'Invitaciones', end: false },
  { to: '/admin/anuncios', label: 'Anuncios', end: false },
]

/** Panel de administración: cabecera carbón, visualmente separada de la experiencia del club. */
export function AdminLayout() {
  return (
    <div className="min-h-dvh bg-paper">
      <OfflineBanner />
      <header className="bg-[#1f2321] text-[#ece6d8]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <ShieldCheck className="size-6 text-[#c9a56a]" aria-hidden />
            <div>
              <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[#c9a56a]">Páginas Compartidas</p>
              <h1 className="text-xl text-[#ece6d8]">Administración</h1>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <NavLink
              to="/"
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm text-[#ece6d8]/80 transition hover:bg-white/10"
            >
              <ArrowLeft className="size-4" aria-hidden />
              Volver al club
            </NavLink>
            <ThemeToggle className="text-[#ece6d8]/80 hover:bg-white/10 hover:text-white" />
          </div>
        </div>
        <nav aria-label="Administración" className="mx-auto flex max-w-5xl gap-1 px-4 sm:px-8">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  'inline-flex min-h-11 items-center border-b-2 px-4 text-sm font-medium transition',
                  isActive ? 'border-[#c9a56a] text-white' : 'border-transparent text-[#ece6d8]/70 hover:text-white',
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
        <Outlet />
      </main>
    </div>
  )
}
