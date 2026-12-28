import { Link } from 'react-router-dom'
import { ArrowRight, PenLine } from 'lucide-react'
import { cn } from '@/utils/cn'
import { decorOf, useFireplaces, useInbox, useNow } from '../hooks'
import { stockingHex } from '../options'
import { isWritingSeason, openDateFor, opensInLabel, plural, seasonYear } from '../season'
import { SnowLayer } from './FireplaceScene'
import { StockingDot } from './LetterComposer'

const BULBS = ['#ff4d4d', '#ffd23f', '#4cd37a', '#4da3ff', '#ff9a3c', '#ff6fb5']

/** Guirnalda de foquitos que cuelga en la parte de arriba de las tarjetas de temporada. */
function LightString({ count = 18 }: { count?: number }) {
  return (
    <svg viewBox={`0 0 ${count * 40} 34`} preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-8 w-full" aria-hidden>
      <path d={Array.from({ length: count }, (_, i) => `${i ? '' : 'M0 4 '}Q ${i * 40 + 20} 18 ${i * 40 + 40} 4`).join(' ')} fill="none" stroke="#0e2318" strokeWidth={1.5} opacity={0.8} />
      {Array.from({ length: count }, (_, i) => (
        <g key={i} className="xmas-twinkle" style={{ animationDelay: `${(i * 0.41) % 2.4}s` }}>
          <circle cx={i * 40 + 20} cy={18} r={9} fill={BULBS[i % BULBS.length]} opacity={0.35} />
          <rect x={i * 40 + 18} y={9} width={4} height={4} rx={1} fill="#2a2a2a" />
          <ellipse cx={i * 40 + 20} cy={18} rx={4} ry={5.5} fill={BULBS[i % BULBS.length]} />
        </g>
      ))}
    </svg>
  )
}

/** Chimenea mini (ícono animado) para las tarjetas. */
function MiniFireplace({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 120 110" className={className} aria-hidden>
      <rect x={10} y={28} width={100} height={74} rx={3} fill="#a3412d" />
      {[38, 52, 66, 80, 94].map((y, r) => [0, 1, 2, 3, 4].map((c) => (
        <rect key={`${y}-${c}`} x={12 + c * 20 + (r % 2 ? -10 : 0)} y={y - 9} width={18} height={12} rx={1} fill={(r + c) % 3 ? '#b14b33' : '#963826'} />
      )))}
      <rect x={4} y={20} width={112} height={10} rx={2} fill="#5b301b" />
      <path d="M34 102 L 34 64 Q 34 50 50 50 L 70 50 Q 86 50 86 64 L 86 102 Z" fill="#24100a" />
      <ellipse cx={60} cy={90} rx={24} ry={16} fill="#ff8a2a" opacity={0.45} className="xmas-glow" />
      <g transform="translate(60 98)">
        <path className="xmas-flame" d="M0 0 C -14 -2 -14 -22 -2 -38 C 0 -28 8 -26 6 -18 C 14 -24 14 -32 12 -36 C 20 -20 16 -2 0 0 Z" fill="#ff8f1f" />
        <path className="xmas-flame" style={{ animationDelay: '0.3s' }} d="M0 0 C -7 -1 -8 -14 0 -24 C 8 -14 7 -1 0 0 Z" fill="#ffe17a" />
      </g>
      <rect x={42} y={96} width={36} height={6} rx={3} fill="#5b3420" />
      {[30, 60, 90].map((x, i) => (
        <g key={x} className="xmas-sway" style={{ transformOrigin: `${x}px 30px`, transformBox: 'view-box', animationDelay: `${i * -0.7}s` }}>
          <path d={`M${x - 6} 34 L ${x + 6} 34 L ${x + 6} 52 C ${x + 6} 55 ${x + 9} 56 ${x + 12} 57 C ${x + 16} 59 ${x + 14} 66 ${x + 9} 66 C ${x + 3} 66 ${x - 4} 64 ${x - 6} 60 Z`} fill={color} />
          <rect x={x - 8} y={29} width={16} height={7} rx={3} fill="#fbf7ef" />
        </g>
      ))}
    </svg>
  )
}

/** Botón grande de temporada para el inicio: lleva a tu chimenea y a mandar cartas. */
export function SeasonBanner({ userId }: { userId: string }) {
  const now = useNow(60_000)
  const inbox = useInbox(isWritingSeason(now))
  const fireplaces = useFireplaces()
  if (!isWritingSeason(now)) return null
  const season = seasonYear(now)
  const openDate = openDateFor(season)
  const mine = (inbox.data ?? []).filter((l) => l.season_year === season)
  const opened = now >= openDate || mine.some((l) => l.opened)
  const color = stockingHex(decorOf(fireplaces.data, userId).stocking)

  return (
    <section aria-label="Temporada navideña" className="relative isolate overflow-hidden rounded-[1.75rem] text-[#fbf3e4] shadow-lift"
      style={{ background: 'radial-gradient(90% 140% at 85% 110%, #7a1f2b 0%, transparent 55%), radial-gradient(70% 120% at 15% 0%, #2f5c45 0%, transparent 60%), linear-gradient(135deg, #173527 0%, #1d3f30 55%, #3a1a1f 100%)' }}>
      <SnowLayer count={22} />
      <LightString />
      <div className="relative flex flex-col gap-5 px-6 pb-6 pt-10 sm:flex-row sm:items-center sm:gap-7 sm:px-8 sm:pb-7">
        <Link to="/chimenea" aria-label="Ir a mi chimenea" className="mx-auto shrink-0 sm:mx-0">
          <span className="relative grid size-32 place-items-center rounded-full bg-[#fbf3e4]/10 ring-1 ring-[#fbf3e4]/20 transition hover:scale-105 sm:size-36">
            <span className="absolute inset-3 rounded-full bg-[#ff9a3c]/20 blur-xl" />
            <MiniFireplace color={color} className="relative w-24 sm:w-28" />
            {mine.length > 0 && (
              <span className="absolute -right-1 top-2 grid min-w-8 place-items-center rounded-full bg-[#e2612f] px-2 py-1 text-sm font-bold text-white shadow-lift ring-2 ring-[#173527]">
                {mine.length}
              </span>
            )}
          </span>
        </Link>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#f2c94c]">Temporada navideña · {season}</p>
          <h2 className="mt-2 font-serif text-[1.9rem] font-semibold italic leading-[1.08] sm:text-[2.2rem]">
            {opened ? '¡Ya puedes abrir tus cartas!' : 'La chimenea del club está encendida'}
          </h2>
          <p className="mt-2 text-[0.95rem] text-[#fbf3e4]/80">
            {mine.length > 0
              ? opened
                ? `Tienes ${plural(mine.length, 'carta esperándote', 'cartas esperándote')} en tus calcetines.`
                : `Tienes ${plural(mine.length, 'carta sellada', 'cartas selladas')} · se abren ${opensInLabel(openDate, now)}.`
              : 'Déjale una carta a quien quieras del club. Todas se abren el 31 de diciembre.'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5 sm:justify-start">
            <Link to="/chimenea" className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-[#f2c94c] px-6 font-semibold text-[#2a1d14] shadow-soft transition hover:brightness-105 active:scale-[0.98]">
              {opened && mine.length > 0 ? 'Abrir mis cartas' : 'Ir a mi chimenea'}
              <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <Link to="/chimenea?enviar=1" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[#fbf3e4]/35 bg-[#fbf3e4]/10 px-5 font-medium backdrop-blur transition hover:bg-[#fbf3e4]/20 active:scale-[0.98]">
              <PenLine className="size-4" aria-hidden /> Mandar una carta
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Acceso a tu chimenea desde el perfil. */
export function FireplaceProfileCard({ userId, className }: { userId: string; className?: string }) {
  const now = useNow(60_000)
  const inbox = useInbox()
  const fireplaces = useFireplaces()
  const season = seasonYear(now)
  const writing = isWritingSeason(now)
  const mine = (inbox.data ?? []).filter((l) => l.season_year === season)
  if (!writing && (inbox.data ?? []).length === 0) return null
  const openDate = openDateFor(season)
  const opened = now >= openDate || mine.some((l) => l.opened)
  const color = stockingHex(decorOf(fireplaces.data, userId).stocking)

  return (
    <Link to="/chimenea" className={cn('group relative isolate flex items-center gap-4 overflow-hidden rounded-card p-5 text-[#fbf3e4] shadow-soft transition hover:shadow-lift', className)}
      style={{ background: 'linear-gradient(120deg, #173527 0%, #24473a 60%, #5a1d26 100%)' }}>
      <SnowLayer count={12} />
      <span className="relative grid size-16 shrink-0 place-items-center rounded-2xl bg-[#fbf3e4]/10 ring-1 ring-[#fbf3e4]/20">
        <MiniFireplace color={color} className="w-12" />
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="flex items-center gap-2 font-serif text-xl">Mi chimenea <StockingDot hex={color} className="h-5" /></span>
        <span className="block text-sm text-[#fbf3e4]/80">
          {mine.length === 0
            ? 'Aún sin cartas · manda la tuya a alguien del club'
            : opened
              ? `${plural(mine.length, 'carta lista', 'cartas listas')} para abrir`
              : `${plural(mine.length, 'carta sellada', 'cartas selladas')} · se abren ${opensInLabel(openDate, now)}`}
        </span>
      </span>
      <ArrowRight className="relative size-5 shrink-0 text-[#f2c94c] transition group-hover:translate-x-1" aria-hidden />
    </Link>
  )
}
