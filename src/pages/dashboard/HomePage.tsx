import { AnnouncementImage } from '@/features/club/components/AnnouncementImage'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Flame, Pin, Plus, Stamp, Vote } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Spinner } from '@/components/ui/Spinner'
import { PostCard } from '@/features/community/components/PostCard'
import { useFeed } from '@/features/community/hooks'
import { Feed } from '@/features/community/components/Feed'
import { summarizeShelf } from '@/features/dashboard/summary'
import { useAnnouncements, useMeetings, usePolls, useReadingNow } from '@/features/club/hooks'
import { pollState, splitMeetings } from '@/features/club/logic'
import { BADGES } from '@/features/gamification/badges'
import { useBadges, useChallenges, useProgressDays } from '@/features/gamification/hooks'
import { currentStreak } from '@/features/gamification/logic'
import { challengeStatus } from '@/features/gamification/logic'
import { BookCover } from '@/features/library/components/BookCover'
import { QuickProgress } from '@/features/library/components/QuickProgress'
import { ProgressBar } from '@/features/library/components/ProgressBar'
import { progressPercent } from '@/features/library/progress'
import { useMyShelf } from '@/features/library/hooks'
import { firstName, formatDateTime, greetingForHour, timeAgo, todayISO } from '@/utils/format'
import { SeasonBanner } from '@/features/letters/components/SeasonCards'

function Section({ title, to, id, children }: { title: string; to?: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-label={title} className="scroll-mt-20 space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl">{title}</h2>
        {to && (
          <Link to={to} className="inline-flex min-h-9 items-center gap-1 text-sm text-forest underline-offset-4 hover:underline">
            Ver todo <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

const quiet = <p className="text-sm text-ink-soft">Por ahora no hay nada aquí.</p>

export function HomePage() {
  const { profile } = useAuth()
  const userId = profile?.id ?? ''
  const shelf = useMyShelf(userId)
  const announcements = useAnnouncements(3)
  const meetings = useMeetings()
  const polls = usePolls()
  const challenges = useChallenges()
  const readingNow = useReadingNow()
  const feed = useFeed(userId)
  const badges = useBadges(userId)
  const days = useProgressDays(userId)
  if (!profile) return null

  const hour = Number(new Intl.DateTimeFormat('es-MX', { hour: 'numeric', hour12: false, timeZone: 'America/Mexico_City' }).format(new Date())) % 24
  const today = todayISO()
  const summary = summarizeShelf(shelf.data ?? [], today.slice(0, 4))
  const next = splitMeetings(meetings.data ?? []).upcoming[0]
  const openPolls = (polls.data ?? []).filter((p) => pollState(p) === 'open')
  const activeChallenges = (challenges.data ?? []).filter((c) => challengeStatus(c, today) === 'active')
  const recent = (feed.data?.pages[0] ?? []).slice(0, 3)
  const streak = currentStreak(days.data ?? [], today)
  const loggedToday = (days.data ?? []).includes(today)
  const earnedCount = badges.data?.length ?? 0
  const isStaff = profile.role === 'admin' || profile.role === 'moderator'

  return (
    <div className="space-y-10">
      <header className="space-y-5">
        <div>
          <p className="eyebrow">Inicio</p>
          <h1 className="mt-2 text-4xl sm:text-5xl">
            {greetingForHour(hour)}, {firstName(profile.full_name)}
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          {summary.reading.length > 0 ? (
            <a href="#mi-lectura" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 font-medium text-forest-ink shadow-soft transition hover:brightness-110">
              Registrar mi avance de hoy
            </a>
          ) : (
            <Link to="/libros" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 font-medium text-forest-ink shadow-soft transition hover:brightness-110">
              Elegir qué leer
            </Link>
          )}
          <Link to="/comunidad" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-5 font-medium transition hover:bg-sunken">
            <Plus className="size-4" aria-hidden /> Publicar
          </Link>
        </div>
      </header>

      <SeasonBanner userId={profile.id} />

      <div className="grid gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-10 lg:col-start-1 lg:row-start-1">
      {(announcements.data?.length ?? 0) > 0 && (
        <Section title="Anuncios">
          <ul className="space-y-3">
            {announcements.data?.map((a) => (
              <li key={a.id} className="rounded-card border border-bronze/40 bg-bronze-soft p-4">
                <p className="flex items-center gap-2 font-medium">
                  {a.pinned && <Pin className="size-4 text-bronze" aria-label="Fijado" />} {a.title}
                </p>
                {a.body && <p className="mt-1 whitespace-pre-line text-sm">{a.body}</p>}
                <AnnouncementImage path={a.image_path} />
                <p className="mt-1 text-xs text-ink-soft">{timeAgo(a.created_at)}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Mi lectura" to="/libros" id="mi-lectura">
        {shelf.isLoading ? (
          <Spinner />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <Card className="p-4"><p className="font-serif text-3xl">{summary.reading.length}</p><p className="text-sm text-ink-soft">leyendo</p></Card>
              <Card className="p-4"><p className="font-serif text-3xl">{summary.finishedThisYear}</p><p className="text-sm text-ink-soft">este año</p></Card>
              <Card className="p-4"><p className="font-serif text-3xl">{summary.wantToRead}</p><p className="text-sm text-ink-soft">pendientes</p></Card>
            </div>
            {summary.reading.length === 0 ? (
              <p className="text-sm text-ink-soft">No estás leyendo nada ahora. <Link to="/libros" className="text-forest underline underline-offset-4">Elige un libro del catálogo</Link>.</p>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {summary.reading.slice(0, 4).map((e) => {
                  const percent = progressPercent(e.current_page, e.book.page_count)
                  return (
                    <li key={e.book_id} className="space-y-0 rounded-card border border-line bg-surface p-3 shadow-soft">
                      <Link to={`/libros/${e.book_id}`} className="flex gap-4 pb-3">
                        <BookCover title={e.book.title} url={e.book.cover_url} className="w-14 shrink-0" />
                        <div className="min-w-0 flex-1 space-y-2 self-center">
                          <p className="line-clamp-2 font-medium leading-snug">{e.book.title}</p>
                          {percent !== null ? (
                            <>
                              <ProgressBar percent={percent} label={`Avance de ${e.book.title}`} />
                              <p className="text-xs text-ink-soft">Página {e.current_page ?? 0} de {e.book.page_count} · {percent}%</p>
                            </>
                          ) : (
                            <p className="text-xs text-ink-soft">{e.current_page ? `Página ${e.current_page}` : 'Registra tu avance'}</p>
                          )}
                        </div>
                      </Link>
                      <QuickProgress userId={userId} entry={e} />
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </Section>


        </div>

        <aside className="min-w-0 space-y-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:sticky lg:top-8 lg:self-start">
      <Link
        to="/pasaporte"
        className="group flex items-center gap-4 rounded-card border border-bronze/40 bg-bronze-soft p-5 shadow-soft transition hover:shadow-lift"
      >
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-bronze text-forest-ink">
          <Stamp className="size-7" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xl">Mi pasaporte de lectura</span>
          <span className="block text-sm text-ink-soft">
            {earnedCount} de {BADGES.length} insignias · <Flame className="mb-0.5 inline size-3.5 text-bronze" aria-hidden /> racha de {streak} {streak === 1 ? 'día' : 'días'} · {loggedToday ? 'hoy ya cuenta ✓' : 'registra tu avance hoy'}
          </span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-bronze transition group-hover:translate-x-1" aria-hidden />
      </Link>

      <Link to="/estadisticas" className="flex items-center justify-between rounded-card border border-line bg-surface p-4 shadow-soft transition hover:shadow-lift">
        <span>
          <span className="block font-serif text-lg">El club en números</span>
          <span className="block text-sm text-ink-soft">Estadísticas y «Nuestro año entre páginas»</span>
        </span>
        <ArrowRight className="size-5 text-bronze" aria-hidden />
      </Link>

        <Section title="Próxima reunión" to="/reuniones">
          {meetings.isLoading ? <Spinner /> : next ? (
            <Link to="/reuniones" className="flex gap-3 rounded-card border border-line bg-surface p-4 shadow-soft transition hover:shadow-lift">
              <CalendarDays className="mt-0.5 size-5 shrink-0 text-bronze" aria-hidden />
              <span>
                <span className="block font-medium">{next.title}</span>
                <span className="block text-sm text-ink-soft">{formatDateTime(next.starts_at)}</span>
                {next.location && <span className="block text-sm text-ink-soft">{next.location}</span>}
              </span>
            </Link>
          ) : quiet}
        </Section>

        <Section title="Votaciones abiertas" to="/votaciones">
          {polls.isLoading ? <Spinner /> : openPolls.length === 0 ? quiet : (
            <ul className="space-y-2">
              {openPolls.slice(0, 3).map((p) => (
                <li key={p.id}>
                  <Link to="/votaciones" className="flex items-center gap-3 rounded-card border border-line bg-surface p-4 shadow-soft transition hover:shadow-lift">
                    <Vote className="size-5 shrink-0 text-bronze" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{p.title}</span>
                      <span className="block text-xs text-ink-soft">Cierra {formatDateTime(p.closes_at)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Retos activos" to="/retos">
          {challenges.isLoading ? <Spinner /> : activeChallenges.length === 0 ? quiet : (
            <ul className="space-y-2">
              {activeChallenges.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <Link to="/retos" className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 shadow-soft transition hover:shadow-lift">
                    <span className="min-w-0 truncate font-medium">{c.title}</span>
                    <Badge tone="forest">{c.goal_books} {c.goal_books === 1 ? 'libro' : 'libros'}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="El club está leyendo">
          {readingNow.isLoading ? <Spinner /> : (readingNow.data?.length ?? 0) === 0 ? (
            <p className="text-sm text-ink-soft">Aparecen aquí los libros de quienes comparten su avance.</p>
          ) : (
            <ul className="flex gap-3 overflow-x-auto pb-1">
              {readingNow.data?.map((b) => (
                <li key={b.book_id} className="w-20 shrink-0">
                  <Link to={`/libros/${b.book_id}`} className="block space-y-1.5">
                    <BookCover title={b.title} url={b.cover_url} />
                    <span className="block text-center text-xs text-ink-soft">{b.readers} {b.readers === 1 ? 'lector' : 'lectores'}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
      {profile.role === 'admin' && (
        <Link to="/admin/invitaciones" className="group flex min-h-14 items-center justify-between rounded-card border border-line bg-surface px-6 shadow-soft transition hover:shadow-lift">
          <span>
            <span className="block font-medium">Invitar a alguien al club</span>
            <span className="block text-sm text-ink-soft">Genera un enlace de un solo uso</span>
          </span>
          <ArrowRight className="size-5 text-bronze transition group-hover:translate-x-1" aria-hidden />
        </Link>
      )}
        </aside>
        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
      <Section title="Actividad reciente" to="/comunidad">
        {/* Celular: todo el feed, con "Ver más". Escritorio: las 3 publicaciones más recientes. */}
        <div className="lg:hidden">
          <Feed userId={profile.id} isStaff={isStaff} />
        </div>
        <div className="hidden lg:block">
        {feed.isLoading ? <Spinner /> : recent.length === 0 ? (
          <p className="text-sm text-ink-soft">Aún no hay publicaciones. <Link to="/comunidad" className="text-forest underline underline-offset-4">Escribe la primera</Link>.</p>
        ) : (
          <div className="space-y-4">
            {recent.map((post) => (
              <PostCard key={post.id} post={post} userId={profile.id} isStaff={isStaff} mine={post.book_id ? (() => { const e = shelf.data?.find((x) => x.book_id === post.book_id); return e ? { status: e.status, current_page: e.current_page } : undefined })() : undefined} />
            ))}
          </div>
        )}
      </div>
      </Section>
        </div>
      </div>
    </div>
  )
}
