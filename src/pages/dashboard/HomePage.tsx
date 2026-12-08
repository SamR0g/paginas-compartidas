import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { Card } from '@/components/ui/Card'
import { firstName, greetingForHour } from '@/utils/format'

// Lo que viene en el producto. Es solo informativo: no son botones ni aparentan funcionar.
const COMING_SOON = [
  'Salas de lectura con protección de spoilers',
  'Reuniones del club y encuestas para elegir el próximo libro',
  'Nuestro año entre páginas: estadísticas del club',
]

export function HomePage() {
  const { profile } = useAuth()
  if (!profile) return null
  const hour = Number(new Intl.DateTimeFormat('es-MX', { hour: 'numeric', hour12: false, timeZone: 'America/Mexico_City' }).format(new Date())) % 24

  return (
    <div className="space-y-10">
      <header>
        <p className="eyebrow">Inicio</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">
          {greetingForHour(hour)}, {firstName(profile.full_name)}
        </h1>
        <p className="mt-3 max-w-xl text-lg text-ink-soft">Este es tu espacio dentro del club.</p>
      </header>

      <Card className="space-y-4">
        <h2 className="text-2xl">Seguimos construyendo el club</h2>
        <p className="text-ink-soft">Ya funcionan la biblioteca, el avance, la comunidad, los retos con insignias y las notificaciones. Lo siguiente en llegar:</p>
        <ul className="space-y-2.5">
          {COMING_SOON.map((item) => (
            <li key={item} className="flex items-start gap-3 text-[0.95rem]">
              <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-bronze" />
              {item}
            </li>
          ))}
        </ul>
      </Card>

      <Link
        to="/libros"
        className="group flex min-h-14 items-center justify-between rounded-card border border-line bg-surface px-6 shadow-soft transition hover:shadow-lift"
      >
        <span>
          <span className="block font-medium">Ir a la biblioteca</span>
          <span className="block text-sm text-ink-soft">Tu estantería y el catálogo del club</span>
        </span>
        <ArrowRight className="size-5 text-bronze transition group-hover:translate-x-1" aria-hidden />
      </Link>

      {profile.role === 'admin' && (
        <Link
          to="/admin/invitaciones"
          className="group flex min-h-14 items-center justify-between rounded-card border border-line bg-surface px-6 shadow-soft transition hover:shadow-lift"
        >
          <span>
            <span className="block font-medium">Invitar a alguien al club</span>
            <span className="block text-sm text-ink-soft">Genera un enlace de un solo uso</span>
          </span>
          <ArrowRight className="size-5 text-bronze transition group-hover:translate-x-1" aria-hidden />
        </Link>
      )}
    </div>
  )
}
