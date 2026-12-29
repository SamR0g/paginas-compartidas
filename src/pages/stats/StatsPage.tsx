import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Card } from '@/components/ui/Card'
import { ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { useAvatarUrl } from '@/features/profile/hooks'
import { BarList, MonthlyChart } from '@/features/stats/components/Charts'
import { TopBooks } from '@/features/stats/components/TopBooks'
import { YearPicker } from '@/features/stats/components/YearPicker'
import { useClubStats } from '@/features/stats/hooks'
import { formatDateOnly, todayISO } from '@/utils/format'
import { cn } from '@/utils/cn'

function Kpi({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-card border border-line bg-surface p-4 text-center shadow-soft">
      <p className="font-serif text-3xl">{value}</p>
      <p className="text-sm text-ink-soft">{label}</p>
    </div>
  )
}

function Member({ m, rank }: { m: { full_name: string; username: string | null; avatar_path: string | null; points: number }; rank: number }) {
  const url = useAvatarUrl(m.avatar_path)
  const inner = (
    <>
      <span className="w-5 text-center font-serif text-lg text-bronze">{rank}</span>
      <Avatar name={m.full_name} url={url} size="sm" />
      <span className="min-w-0 flex-1 truncate font-medium">{m.full_name}</span>
      <span className="text-sm tabular-nums text-ink-soft">{m.points} aportes</span>
    </>
  )
  return (
    <li>
      {m.username ? (
        <Link to={`/u/${m.username}`} className="flex items-center gap-3 rounded-lg p-1 hover:bg-sunken">{inner}</Link>
      ) : (
        <div className="flex items-center gap-3 p-1">{inner}</div>
      )}
    </li>
  )
}

/** Estadísticas del club: solo agregados; nadie ve qué leyó cada quien. */
export function StatsPage() {
  const current = Number(todayISO().slice(0, 4))
  const [year, setYear] = useState(current)
  const [metric, setMetric] = useState<'books' | 'pages'>('books')
  const stats = useClubStats(year)
  const s = stats.data

  return (
    <div className="min-w-0 space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Estadísticas</p>
          <h1 className="mt-2 text-4xl sm:text-5xl">El club en números</h1>
        </div>
        <YearPicker year={year} current={current} onChange={setYear} />
      </header>

      <Link
        to={`/anio?y=${year}`}
        className="flex items-center gap-4 rounded-card border border-bronze/40 bg-bronze-soft p-5 shadow-soft transition hover:shadow-lift"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-bronze text-forest-ink">
          <Sparkles className="size-6" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block font-serif text-xl">Nuestro año entre páginas {year}</span>
          <span className="block text-sm text-ink-soft">El resumen del club, de diapositiva en diapositiva.</span>
        </span>
      </Link>

      {stats.isLoading ? (
        <Spinner />
      ) : stats.isError || !s ? (
        <ErrorState onRetry={() => stats.refetch()} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Kpi value={s.books_finished} label={s.books_finished === 1 ? 'libro terminado' : 'libros terminados'} />
            <Kpi value={s.pages.toLocaleString('es-MX')} label="páginas leídas" />
            <Kpi value={s.readers} label={`de ${s.members} ${s.readers === 1 ? 'lector' : 'lectores'}`} />
            <Kpi value={s.avg_rating ?? '—'} label="calificación media" />
          </div>

          <Card className="min-w-0 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-2xl">Evolución mensual</h2>
              <div className="flex gap-1 rounded-full bg-sunken p-1 text-sm">
                {(['books', 'pages'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setMetric(k)}
                    className={cn('min-h-9 rounded-full px-3 font-medium', metric === k ? 'bg-surface shadow-soft' : 'text-ink-soft')}
                  >
                    {k === 'books' ? 'Libros' : 'Páginas'}
                  </button>
                ))}
              </div>
            </div>
            <MonthlyChart values={s.monthly.map((m) => m[metric])} unit={metric === 'books' ? 'libros' : 'páginas'} />
          </Card>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="min-w-0 space-y-4">
              <h2 className="text-2xl">Los más leídos</h2>
              <TopBooks books={s.top_books} metric="readers" />
            </Card>
            <Card className="min-w-0 space-y-4">
              <h2 className="text-2xl">Los mejor calificados</h2>
              <TopBooks books={s.best_rated} metric="rating" />
            </Card>
            <Card className="min-w-0 space-y-4">
              <h2 className="text-2xl">Géneros populares</h2>
              <BarList rows={s.genres} />
              {s.genres.length > 0 && s.genres.every((g) => g.name === 'Sin género') && (
                <p className="text-xs text-ink-soft">Asigna un género a tus libros (editar libro) para ver esta gráfica completa.</p>
              )}
            </Card>
            <Card className="min-w-0 space-y-4">
              <h2 className="text-2xl">Autores más leídos</h2>
              <BarList rows={s.authors} />
            </Card>
            <Card className="min-w-0 space-y-4">
              <h2 className="text-2xl">Integrantes más activos</h2>
              <p className="text-xs text-ink-soft">Publicaciones, comentarios y asistencia a reuniones.</p>
              {s.top_members.length === 0 ? (
                <p className="text-sm text-ink-soft">Sin datos todavía.</p>
              ) : (
                <ul className="space-y-1">{s.top_members.map((m, i) => <Member key={m.id} m={m} rank={i + 1} />)}</ul>
              )}
            </Card>
            <Card className="min-w-0 space-y-4">
              <h2 className="text-2xl">Reuniones y retos</h2>
              <BarList rows={s.meetings.map((m) => ({ name: `${m.title} · ${formatDateOnly(m.starts_at.slice(0, 10))}`, count: m.going }))} empty="Sin reuniones este año." />
              {s.challenges.length > 0 && (
                <>
                  <h3 className="pt-2 text-sm font-medium text-ink-soft">Participación en retos</h3>
                  <BarList rows={s.challenges.map((c) => ({ name: c.title, count: c.participants }))} />
                </>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
