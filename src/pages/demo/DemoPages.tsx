import { Link } from 'react-router-dom'
import { CalendarDays, MapPin, MessageCircle, Heart, Star, Trophy, Vote } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ProgressBar } from '@/features/library/components/ProgressBar'
import { cn } from '@/utils/cn'
import { DEMO_ANNOUNCEMENT, DEMO_BOOKS, DEMO_CHALLENGE, DEMO_MEETING, DEMO_MEMBERS, DEMO_POLL, DEMO_POSTS, DEMO_READING, DEMO_STATS, type DemoBook } from './demo-data'

function Cover({ book, className }: { book: DemoBook; className?: string }) {
  return (
    <div className={cn('flex aspect-[2/3] flex-col justify-between overflow-hidden rounded-lg bg-gradient-to-br p-3 text-white shadow-soft', book.tone, className)} aria-label={`Portada de ${book.title}`}>
      <span className="h-px w-8 bg-white/60" aria-hidden />
      <span className="font-serif text-[0.95rem] leading-tight">{book.title}</span>
      <span className="text-[0.62rem] uppercase tracking-wider text-white/75">{book.author}</span>
    </div>
  )
}

function Section({ title, children, to }: { title: string; children: React.ReactNode; to?: string }) {
  return (
    <section aria-label={title} className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl">{title}</h2>
        {to && <Link to={to} className="text-sm text-forest underline-offset-4 hover:underline">Ver todo</Link>}
      </div>
      {children}
    </section>
  )
}

function PostList({ limit }: { limit?: number }) {
  return (
    <div className="space-y-4">
      {DEMO_POSTS.slice(0, limit).map((p) => (
        <Card key={p.id} className="space-y-3">
          <div className="flex items-center gap-3">
            <Avatar name={p.author} size="md" />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{p.author}</p>
              <p className="text-sm text-ink-soft">{p.when}</p>
            </div>
            {p.kind === 'Reseña' && <Badge tone="bronze">Reseña</Badge>}
          </div>
          {p.book && <p className="inline-flex rounded-full bg-sunken px-3 py-1 text-sm">{p.book}</p>}
          {p.rating > 0 && (
            <div className="flex gap-0.5 text-bronze" aria-label={`${p.rating} de 5 estrellas`}>
              {Array.from({ length: 5 }, (_, i) => <Star key={i} className={cn('size-4', i < p.rating ? 'fill-current' : 'opacity-30')} aria-hidden />)}
            </div>
          )}
          <p className="text-[0.98rem] leading-relaxed">{p.body}</p>
          <div className="flex gap-5 text-sm text-ink-soft">
            <span className="inline-flex items-center gap-1.5"><Heart className="size-4" aria-hidden /> {p.likes}</span>
            <span className="inline-flex items-center gap-1.5"><MessageCircle className="size-4" aria-hidden /> {p.comments}</span>
          </div>
        </Card>
      ))}
    </div>
  )
}

function MeetingCard() {
  return (
    <Card className="space-y-2">
      <p className="font-serif text-lg">{DEMO_MEETING.title}</p>
      <p className="flex items-center gap-2 text-sm text-ink-soft"><CalendarDays className="size-4" aria-hidden /> {DEMO_MEETING.when}</p>
      <p className="flex items-center gap-2 text-sm text-ink-soft"><MapPin className="size-4" aria-hidden /> {DEMO_MEETING.place}</p>
      <p className="text-sm">{DEMO_MEETING.going} personas confirmadas</p>
    </Card>
  )
}

function PollCard() {
  return (
    <Card className="space-y-3">
      <p className="flex items-center gap-2 font-serif text-lg"><Vote className="size-5 text-bronze" aria-hidden /> {DEMO_POLL.title}</p>
      {DEMO_POLL.options.map((o) => (
        <div key={o.label} className="space-y-1">
          <div className="flex justify-between text-sm"><span>{o.label}</span><span className="text-ink-soft">{o.pct}%</span></div>
          <ProgressBar percent={o.pct} label={o.label} />
        </div>
      ))}
      <p className="text-xs text-ink-soft">{DEMO_POLL.closes} · el voto es secreto</p>
    </Card>
  )
}

function ChallengeCard() {
  return (
    <Card className="space-y-3">
      <p className="flex items-center gap-2 font-serif text-lg"><Trophy className="size-5 text-bronze" aria-hidden /> {DEMO_CHALLENGE.title}</p>
      <p className="text-sm text-ink-soft">Leer {DEMO_CHALLENGE.goal} libros · {DEMO_CHALLENGE.ends}</p>
      <ProgressBar percent={Math.round((DEMO_CHALLENGE.done / DEMO_CHALLENGE.goal) * 100)} label="Avance del reto" />
      <p className="text-sm">{DEMO_CHALLENGE.done} de {DEMO_CHALLENGE.goal} libros</p>
    </Card>
  )
}

export function DemoHome() {
  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <p className="eyebrow">Así se ve el club por dentro</p>
        <h1 className="text-4xl">Buenas tardes, lectora</h1>
        <p className="text-ink-soft">Un recorrido por Páginas Compartidas con datos de ejemplo.</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-10">
          <Section title="Anuncios">
            <div className="rounded-card border border-bronze/40 bg-bronze-soft p-4">
              <p className="font-medium">{DEMO_ANNOUNCEMENT.title}</p>
              <p className="mt-1 text-sm">{DEMO_ANNOUNCEMENT.body}</p>
            </div>
          </Section>
          <Section title="Mi lectura">
            <div className="grid gap-3 sm:grid-cols-2">
              {DEMO_READING.map(({ book, page }) => (
                <Card key={book.id} className="flex gap-4">
                  <Cover book={book} className="w-20 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-2 self-center">
                    <p className="font-serif leading-tight">{book.title}</p>
                    <ProgressBar percent={Math.round((page / book.pages) * 100)} label={`Avance de ${book.title}`} />
                    <p className="text-sm text-ink-soft">Página {page} de {book.pages}</p>
                  </div>
                </Card>
              ))}
            </div>
          </Section>
        </div>
        <aside className="min-w-0 space-y-8">
          <Section title="Próxima reunión"><MeetingCard /></Section>
          <Section title="Votaciones abiertas"><PollCard /></Section>
          <Section title="Retos activos"><ChallengeCard /></Section>
        </aside>
      </div>

      <Section title="Actividad reciente" to="/demo/comunidad"><PostList limit={3} /></Section>
    </div>
  )
}

export function DemoLibrary() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-4xl">Biblioteca del club</h1>
        <p className="text-ink-soft">El catálogo compartido: cada quien marca qué quiere leer, qué lee y qué ya terminó.</p>
      </header>
      <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
        {DEMO_BOOKS.map((b) => (
          <li key={b.id} className="space-y-2">
            <Cover book={b} />
            <p className="font-serif leading-tight">{b.title}</p>
            <p className="text-sm text-ink-soft">{b.author} · {b.pages} págs.</p>
            <Badge>{b.genre}</Badge>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function DemoCommunity() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header className="space-y-2">
        <h1 className="text-4xl">Comunidad</h1>
        <p className="text-ink-soft">Publicaciones y reseñas, con aviso de spoiler para cuidar el final de todos.</p>
      </header>
      <PostList />
    </div>
  )
}

export function DemoClub() {
  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-4xl">El club</h1>
        <p className="text-ink-soft">Reuniones, votaciones y retos para leer juntos.</p>
      </header>
      <div className="grid gap-8 md:grid-cols-3">
        <Section title="Reunión"><MeetingCard /></Section>
        <Section title="Votación"><PollCard /></Section>
        <Section title="Reto"><ChallengeCard /></Section>
      </div>
      <Section title="El club en cifras">
        <div className="grid grid-cols-3 gap-3 text-center">
          {DEMO_STATS.map((s) => (
            <Card key={s.label} className="p-4">
              <p className="font-serif text-3xl">{s.value}</p>
              <p className="text-sm text-ink-soft">{s.label}</p>
            </Card>
          ))}
        </div>
      </Section>
      <Section title="Quienes leen">
        <ul className="flex flex-wrap gap-3">
          {DEMO_MEMBERS.map((m) => (
            <li key={m} className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-4 text-sm"><Avatar name={m} size="sm" /> {m}</li>
          ))}
        </ul>
      </Section>
    </div>
  )
}
