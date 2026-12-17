import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ArrowLeft, Camera, Check, Music, Mic, Search, Sparkles, X } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Avatar } from '@/components/ui/Avatar'
import { Spinner } from '@/components/ui/Spinner'
import { useAvatarUrl } from '@/features/profile/hooks'
import { cn } from '@/utils/cn'
import { firstName, formatLongDate } from '@/utils/format'
import type { ClubMember } from '../api'
import {
  COLORS, describeDesign, PAPERS, SEALS, SHAPES, stockingHex,
  type EnvelopeDesign, type EnvelopeShape, type StockingColor,
} from '../options'
import { SongCard } from './LetterParts'
import { VoiceRecorder } from './VoiceRecorder'

export type ComposerStep = 'to' | 'envelope' | 'letter' | 'sent'

export interface Draft {
  step: ComposerStep
  recipient: ClubMember | null
  design: EnvelopeDesign
  signedAs: string
  body: string
  photo: File | null
  extra: 'none' | 'song' | 'voice'
  songTitle: string
  songArtist: string
  audio: Blob | null
}

export const MAX_BODY = 600

export function emptyDraft(signedAs: string, recipient: ClubMember | null = null): Draft {
  return {
    step: recipient ? 'envelope' : 'to',
    recipient,
    design: { shape: 'classic', paper: 'cotton', color: 'rose', seal: 'wax' },
    signedAs,
    body: recipient ? `Hola, ${firstName(recipient.full_name)}:\n` : '',
    photo: null,
    extra: 'none',
    songTitle: '',
    songArtist: '',
    audio: null,
  }
}

/** Panel lateral del sobre y la carta (como una tarjeta de papel junto a la escena). */
export function PanelShell({ title, subtitle, onClose, onBack, children, footer }: {
  title: string; subtitle?: string; onClose?: () => void; onBack?: () => void; children: ReactNode; footer?: ReactNode
}) {
  return (
    <div className="flex max-h-full min-h-0 flex-col overflow-hidden rounded-[1.75rem] border border-line bg-surface shadow-lift">
      <div className="flex items-start gap-3 px-6 pt-6">
        {onBack && (
          <button type="button" onClick={onBack} aria-label="Atrás" className="-ml-2 mt-1 grid size-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-ink">
            <ArrowLeft className="size-5" aria-hidden />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-[1.9rem] leading-tight">{title}</h2>
          {subtitle && <p className="mt-1 text-[0.95rem] text-ink-soft">{subtitle}</p>}
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Cerrar" className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-ink hover:bg-sunken">
            <X className="size-5" aria-hidden />
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 pb-6 pt-5">{children}</div>
      {footer && <div className="border-t border-line bg-surface px-6 py-4">{footer}</div>}
    </div>
  )
}

export function OptionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <p className="text-[0.95rem] text-ink-soft">{children}</p>
      {right && <p className="text-sm font-medium">{right}</p>}
    </div>
  )
}

const tile = (active: boolean) =>
  cn(
    'rounded-2xl border text-left transition active:scale-[0.98]',
    active ? 'border-forest bg-forest text-forest-ink shadow-soft' : 'border-transparent bg-sunken text-ink hover:border-line',
  )

export function Swatch({ hex, label, active, onClick, background }: { hex: string; label: string; active: boolean; onClick: () => void; background?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn('grid size-11 place-items-center rounded-full transition active:scale-95', active ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : 'hover:scale-105')}
    >
      <span className="size-9 rounded-full border border-black/10 shadow-inner" style={background ? { background } : { backgroundColor: hex }} />
    </button>
  )
}

function ShapeIcon({ shape }: { shape: EnvelopeShape }) {
  const dims: Record<EnvelopeShape, [number, number]> = { classic: [26, 18], square: [21, 20], long: [30, 13], postcard: [26, 18] }
  const [w, h] = dims[shape]
  const x = (32 - w) / 2
  const y = (24 - h) / 2
  return (
    <svg viewBox="0 0 32 24" className="h-6 w-8" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" aria-hidden>
      <rect x={x} y={y} width={w} height={h} rx={2} />
      {shape === 'postcard' ? (
        <>
          <line x1={16} y1={y + 3} x2={16} y2={y + h - 3} />
          <rect x={x + w - 7} y={y + 3} width={4} height={5} />
        </>
      ) : (
        <path d={`M${x} ${y} L 16 ${y + h * 0.6} L ${x + w} ${y}`} />
      )}
    </svg>
  )
}

function MemberRow({ m, color, onPick }: { m: ClubMember; color?: StockingColor; onPick: () => void }) {
  const url = useAvatarUrl(m.avatar_path)
  return (
    <li>
      <button type="button" onClick={onPick} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-sunken active:scale-[0.99]">
        <Avatar name={m.full_name} url={url} size="md" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{m.full_name}</span>
          {m.username && <span className="block truncate text-sm text-ink-soft">@{m.username}</span>}
        </span>
        <StockingDot hex={stockingHex(color ?? 'red')} />
      </button>
    </li>
  )
}

export function StockingDot({ hex, className }: { hex: string; className?: string }) {
  return (
    <svg viewBox="0 0 20 26" className={cn('h-6 w-5 shrink-0', className)} aria-hidden>
      <path d="M4 7 L 13 7 L 13 15 C 13 17 15 18 17 18.5 C 20 19.5 19 24 15.5 24 C 12 24 7 23 5 21 C 3.5 19.5 4 17 4 15 Z" fill={hex} />
      <rect x={3} y={2} width={11} height={6} rx={2.5} fill="#fbf7ef" stroke="#e5dccb" strokeWidth={0.6} />
    </svg>
  )
}

export interface LetterComposerProps {
  draft: Draft
  update: (patch: Partial<Draft>) => void
  myId: string
  members: ClubMember[] | undefined
  membersLoading: boolean
  stockingColors: Record<string, StockingColor>
  openDate: Date
  opened: boolean
  sending: boolean
  error: string | null
  onSend: () => void
  onClose: () => void
  onAnother: () => void
}

export function LetterComposer(p: LetterComposerProps) {
  const { draft, update } = p
  const recipientName = draft.recipient ? firstName(draft.recipient.full_name) : ''

  if (draft.step === 'to') return <PickRecipient {...p} />

  if (draft.step === 'envelope') {
    const d = draft.design
    const setDesign = (patch: Partial<EnvelopeDesign>) => update({ design: { ...d, ...patch } })
    return (
      <PanelShell
        title={`Una carta para ${recipientName}`}
        subtitle="Elige tu sobre"
        onClose={p.onClose}
        onBack={() => update({ step: 'to' })}
        footer={
          <button type="button" onClick={() => update({ step: 'letter' })} className="min-h-13 w-full rounded-full bg-forest px-6 py-3.5 text-[1.02rem] font-medium text-forest-ink shadow-soft transition hover:brightness-110 active:scale-[0.99]">
            Siguiente: tu carta
          </button>
        }
      >
        <section>
          <OptionLabel>Forma</OptionLabel>
          <div className="grid grid-cols-4 gap-2">
            {SHAPES.map((s) => (
              <button key={s.key} type="button" aria-pressed={d.shape === s.key} onClick={() => setDesign({ shape: s.key })}
                className={cn(tile(d.shape === s.key), 'flex flex-col items-center gap-1.5 px-1 py-3 text-center text-sm')}>
                <ShapeIcon shape={s.key} />
                {s.label}
              </button>
            ))}
          </div>
        </section>
        <section>
          <OptionLabel>Papel</OptionLabel>
          <div className="grid grid-cols-2 gap-2">
            {PAPERS.map((x) => (
              <button key={x.key} type="button" aria-pressed={d.paper === x.key} onClick={() => setDesign({ paper: x.key })}
                className={cn(tile(d.paper === x.key), 'px-4 py-3')}>
                <span className="block font-medium">{x.label}</span>
                <span className="block font-serif text-sm italic opacity-75">{x.hint}</span>
              </button>
            ))}
          </div>
        </section>
        <section>
          <OptionLabel right={COLORS.find((c) => c.key === d.color)?.label}>Color</OptionLabel>
          <div className="flex flex-wrap gap-1">
            {COLORS.map((c) => <Swatch key={c.key} hex={c.hex} label={c.label} active={d.color === c.key} onClick={() => setDesign({ color: c.key })} />)}
          </div>
        </section>
        <section>
          <OptionLabel>Cierre</OptionLabel>
          <div className="grid grid-cols-2 gap-2">
            {SEALS.map((x) => (
              <button key={x.key} type="button" aria-pressed={d.seal === x.key} onClick={() => setDesign({ seal: x.key })}
                className={cn(tile(d.seal === x.key), 'px-4 py-3 font-medium')}>
                {x.label}
              </button>
            ))}
          </div>
        </section>
      </PanelShell>
    )
  }

  if (draft.step === 'letter') return <WriteLetter {...p} recipientName={recipientName} />

  // Enviada
  return (
    <PanelShell title="¡Carta entregada!" onClose={p.onClose}>
      <div className="space-y-3">
        <p className="text-[1.05rem]">
          Tu carta ya está en la chimenea de <strong>{recipientName}</strong>.
        </p>
        <p className="text-ink-soft">
          {p.opened
            ? 'Ya la puede abrir y leer.'
            : `Le llegó un aviso, pero no sabrá qué dice ni quién la mandó hasta el ${formatLongDate(p.openDate)}.`}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={p.onAnother} className="min-h-12 rounded-full bg-[#e2612f] px-6 font-medium text-white shadow-soft transition hover:brightness-110">
          Mandar otra carta
        </button>
        <button type="button" onClick={p.onClose} className="min-h-12 rounded-full border border-line px-6 font-medium transition hover:bg-sunken">
          Volver a mi chimenea
        </button>
      </div>
    </PanelShell>
  )
}

function PickRecipient(p: LetterComposerProps) {
  const [q, setQ] = useState('')
  const list = useMemo(() => {
    const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
    const term = norm(q.trim())
    return (p.members ?? []).filter((m) => m.id !== p.myId && (!term || norm(`${m.full_name} ${m.username ?? ''}`).includes(term)))
  }, [p.members, p.myId, q])

  return (
    <PanelShell title="Mandar una carta" subtitle="¿Para quién es?" onClose={p.onClose}>
      <label className="relative block">
        <span className="sr-only">Buscar en el club</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar en el club"
          className="min-h-12 w-full rounded-full border border-line bg-paper pl-11 pr-4 text-ink placeholder:text-ink-soft/70 focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30"
        />
      </label>
      {p.membersLoading ? (
        <div className="grid place-items-center py-8"><Spinner /></div>
      ) : list.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink-soft">No encontramos a nadie con ese nombre.</p>
      ) : (
        <ul className="-mx-3 space-y-0.5">
          {list.map((m) => (
            <MemberRow key={m.id} m={m} color={p.stockingColors[m.id]} onPick={() => p.update({
              recipient: m,
              step: 'envelope',
              body: p.draft.body.trim() && !/^Hola, [^:]+:\n?$/.test(p.draft.body) ? p.draft.body : `Hola, ${firstName(m.full_name)}:\n`,
            })} />
          ))}
        </ul>
      )}
    </PanelShell>
  )
}

function WriteLetter(p: LetterComposerProps & { recipientName: string }) {
  const { draft, update } = p
  const photoUrl = useMemo(() => (draft.photo ? URL.createObjectURL(draft.photo) : null), [draft.photo])
  useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl) }, [photoUrl])
  const left = MAX_BODY - draft.body.length
  const valid = draft.signedAs.trim().length > 0 && draft.body.trim().length > 0 && draft.body.length <= MAX_BODY
    && (draft.extra !== 'song' || draft.songTitle.trim().length > 0) && (draft.extra !== 'voice' || Boolean(draft.audio))

  return (
    <PanelShell
      title="Tu carta"
      subtitle={describeDesign(draft.design)}
      onClose={p.onClose}
      onBack={() => update({ step: 'envelope' })}
      footer={
        <div className="space-y-3">
          {p.error && <Alert tone="error">{p.error}</Alert>}
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => update({ step: 'envelope' })} className="min-h-12 shrink-0 text-sm font-medium underline underline-offset-4 hover:text-forest">
              Cambiar el sobre
            </button>
            <button
              type="button"
              onClick={p.onSend}
              disabled={!valid || p.sending}
              className="flex min-h-13 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#e2612f] px-4 py-3.5 text-[1rem] font-medium text-white shadow-soft transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
            >
              {p.sending ? <Spinner className="size-4 text-white" /> : <Sparkles className="size-4" aria-hidden />}
              Dejar en la chimenea
            </button>
          </div>
        </div>
      }
    >
      <label className="block space-y-2">
        <span className="block text-[0.95rem] text-ink-soft">Tu nombre</span>
        <input
          value={draft.signedAs}
          maxLength={40}
          onChange={(e) => update({ signedAs: e.target.value })}
          className="min-h-13 w-full rounded-2xl border border-line bg-paper px-4 text-[1.05rem] focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30"
        />
        <span className="block text-xs text-ink-soft">Así firmarás. Se revela al abrirla.</span>
      </label>

      <label className="block space-y-2">
        <span className="flex items-baseline justify-between text-[0.95rem] text-ink-soft">
          Tu carta <span className={cn('text-sm tabular-nums', left < 40 && 'text-danger')}>{draft.body.length}/{MAX_BODY}</span>
        </span>
        <textarea
          value={draft.body}
          maxLength={MAX_BODY}
          rows={7}
          onChange={(e) => update({ body: e.target.value })}
          placeholder={`Escríbele algo bonito a ${p.recipientName}…`}
          className="letter-paper letter-lines font-hand block w-full resize-none rounded-2xl border border-line py-5 pl-14 pr-4 text-[1.45rem] text-[#2a2722] focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30"
        />
      </label>

      <div className="space-y-2">
        <p className="flex items-center justify-between text-[0.95rem] text-ink-soft">
          <span className="inline-flex items-center gap-2"><Camera className="size-4" aria-hidden /> Foto</span>
          <span className="text-xs">opcional</span>
        </p>
        {draft.photo && photoUrl ? (
          <div className="flex items-center gap-3 rounded-2xl bg-sunken p-2.5">
            <img src={photoUrl} alt="Foto elegida" className="size-14 rotate-[-3deg] rounded-md border-4 border-white object-cover shadow-soft" />
            <span className="flex-1 font-medium">Foto lista</span>
            <button type="button" aria-label="Quitar foto" onClick={() => update({ photo: null })} className="grid size-9 place-items-center rounded-full hover:bg-surface">
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ) : (
          <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-line px-4 text-sm font-medium transition hover:bg-sunken">
            <Camera className="size-4" aria-hidden /> Agregar una foto
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { update({ photo: e.target.files?.[0] ?? null }); e.target.value = '' }} />
          </label>
        )}
      </div>

      <div className="space-y-3 rounded-2xl bg-bronze-soft/60 p-4">
        <p className="text-[0.95rem]">
          <Music className="mr-0.5 inline size-4 align-[-2px]" aria-hidden /><Mic className="mr-1.5 inline size-4 align-[-2px]" aria-hidden />
          Agrega una canción o una nota de voz <span className="text-ink-soft">(solo una)</span>
        </p>
        <div className="grid grid-cols-3 gap-1 rounded-full bg-surface p-1">
          {([['none', 'Nada'], ['song', 'Canción'], ['voice', 'Nota de voz']] as const).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={draft.extra === k} onClick={() => update({ extra: k })}
              className={cn('min-h-10 rounded-full text-sm font-medium transition', draft.extra === k ? 'bg-forest text-forest-ink shadow-soft' : 'text-ink-soft hover:text-ink')}>
              {draft.extra === k && <Check className="mr-1 inline size-3.5" aria-hidden />}{label}
            </button>
          ))}
        </div>
        {draft.extra === 'song' && (
          <div className="space-y-2">
            <input value={draft.songTitle} maxLength={120} onChange={(e) => update({ songTitle: e.target.value })} placeholder="Canción (ej. All I Want for Christmas Is You)"
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30" />
            <input value={draft.songArtist} maxLength={120} onChange={(e) => update({ songArtist: e.target.value })} placeholder="Artista (opcional)"
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30" />
            {draft.songTitle.trim() && <SongCard title={draft.songTitle.trim()} artist={draft.songArtist.trim() || null} compact />}
          </div>
        )}
        {draft.extra === 'voice' && <VoiceRecorder value={draft.audio} onChange={(audio) => update({ audio })} />}
      </div>
    </PanelShell>
  )
}
