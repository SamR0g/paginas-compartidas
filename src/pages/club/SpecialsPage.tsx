import { BarChart3, Dices, EyeOff, Sparkles, Mailbox, Trophy, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ActivityTabs } from '@/features/club/components/ActivityTabs'
import { todayISO } from '@/utils/format'

const items = (year: string): { to: string; title: string; text: string; icon: LucideIcon }[] => [
  { to: '/estadisticas', title: 'El club en números', text: 'Estadísticas, géneros, autores y más.', icon: BarChart3 },
  { to: `/anio?y=${year}`, title: 'Nuestro año entre páginas', text: 'El resumen del año, diapositiva a diapositiva.', icon: Sparkles },
  { to: '/ciegas', title: 'Lectura a ciegas', text: 'Un libro secreto que se revela en su fecha.', icon: EyeOff },
  { to: '/premios', title: 'Premios literarios', text: 'El club vota y corona a sus favoritos.', icon: Trophy },
  { to: '/capsulas', title: 'Cápsula literaria', text: 'Una carta sellada que se abre en la fecha que elijas.', icon: Mailbox },
  { to: '/ruleta', title: 'Ruleta de lectura', text: 'Deja que la suerte elija tu próximo libro.', icon: Dices },
]

/** Puerta de entrada a las actividades especiales del club. */
export function SpecialsPage() {
  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Club</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Más del club</h1>
      </header>
      <ActivityTabs />
      <ul className="grid gap-4 sm:grid-cols-2">
        {items(todayISO().slice(0, 4)).map(({ to, title, text, icon: Icon }) => (
          <li key={to}>
            <Link to={to} className="flex h-full items-center gap-4 rounded-card border border-line bg-surface p-5 shadow-soft transition hover:shadow-lift">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-bronze-soft text-bronze"><Icon className="size-6" aria-hidden /></span>
              <span>
                <span className="block font-serif text-xl">{title}</span>
                <span className="block text-sm text-ink-soft">{text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
