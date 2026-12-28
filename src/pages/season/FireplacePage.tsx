import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Gift, Lock, MailOpen, Palette, PenLine, Sparkles, Trash2 } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { useTheme } from '@/app/providers/ThemeProvider'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { ShareButton } from '@/components/ui/ShareButton'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/States'
import type { SentLetter } from '@/features/letters/api'
import { Envelope } from '@/features/letters/components/Envelope'
import { FireplaceScene, SCENE_TABLE_TOP, SnowLayer } from '@/features/letters/components/FireplaceScene'
import { emptyDraft, LetterComposer, OptionLabel, PanelShell, Swatch, type Draft } from '@/features/letters/components/LetterComposer'
import { LetterReader } from '@/features/letters/components/LetterReader'
import {
  decorOf, useClubMembers, useDeleteLetter, useFireplaces, useInbox, useNow, useSaveFireplace, useSendLetter, useSentLetters,
} from '@/features/letters/hooks'
import { LIGHT_STYLES, RUG_COLORS, STOCKING_COLORS, WALL_COLORS, type FireplaceDecor, type StockingColor } from '@/features/letters/options'
import { countdownTo, isWritingSeason, openDateFor, opensInLabel, plural, seasonYear } from '@/features/letters/season'
import { cn } from '@/utils/cn'
import { firstName, formatLongDate } from '@/utils/format'
import { compressCover, ImageError } from '@/utils/image'

type View = 'home' | 'compose' | 'customize'
// Calcetín donde cae la carta k (la primera al centro). Igual que en la escena.
const FILL_ORDER = [2, 1, 3, 0, 4]
const TABLE_Y = SCENE_TABLE_TOP.y + 0.6

export function FireplacePage() {
  const { profile } = useAuth()
  const { resolved } = useTheme()
  const [params, setParams] = useSearchParams()
  const now = useNow(1000)
  const season = seasonYear(now)
  const openDate = openDateFor(season)
  const opened = now >= openDate
  const writing = isWritingSeason(now)

  const inbox = useInbox()
  const fireplaces = useFireplaces()
  const members = useClubMembers()
  const sent = useSentLetters(profile?.id ?? '', season)
  const send = useSendLetter(profile?.id ?? '')
  const saveDecor = useSaveFireplace(profile?.id ?? '')

  const [view, setView] = useState<View>('home')
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(profile ? firstName(profile.full_name) : ''))
  const [reader, setReader] = useState<{ start: number; past?: boolean } | null>(null)
  const [hint, setHint] = useState<{ text: string; key: number } | null>(null)
  const [flying, setFlying] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  const update = useCallback((patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch })), [])
  const startCompose = useCallback(
    (recipientUsername?: string | null) => {
      const r = recipientUsername ? members.data?.find((m) => m.username === recipientUsername) ?? null : null
      setDraft(emptyDraft(profile ? firstName(profile.full_name) : '', r && r.id !== profile?.id ? r : null))
      setSendError(null)
      setView('compose')
    },
    [members.data, profile],
  )

  // ?para=usuario abre el sobre para esa persona; ?enviar=1 abre la lista del club.
  useEffect(() => {
    const para = params.get('para')
    const enviar = params.get('enviar')
    if (!para && !enviar) return
    if (para && members.isLoading) return
    startCompose(para)
    setParams({}, { replace: true })
  }, [params, members.isLoading, startCompose, setParams])

  useEffect(() => {
    if (!hint) return
    const id = window.setTimeout(() => setHint(null), 2800)
    return () => window.clearTimeout(id)
  }, [hint])

  const current = useMemo(() => (inbox.data ?? []).filter((l) => l.season_year === season), [inbox.data, season])

  // Al dar la medianoche del 31, la base de datos ya entrega el contenido: se vuelve a pedir la bandeja.
  const needsRefresh = (inbox.data ?? []).some((l) => !l.opened && new Date(l.open_at) <= now)
  const { refetch: refetchInbox, isFetching: inboxFetching } = inbox
  useEffect(() => {
    if (needsRefresh && !inboxFetching) void refetchInbox()
  }, [needsRefresh, inboxFetching, refetchInbox])
  const past = useMemo(() => (inbox.data ?? []).filter((l) => l.season_year < season && l.opened), [inbox.data, season])
  const readable = useMemo(() => current.filter((l) => l.opened), [current])
  // La base de datos decide: normalmente el 31, antes si la persona tiene acceso anticipado.
  const mineOpen = opened || current.some((l) => l.opened)

  if (!profile) return null
  const myDecor: FireplaceDecor = decorOf(fireplaces.data, profile.id)
  const composing = view === 'compose'
  const recipient = composing ? draft.recipient : null
  const sceneDecor: FireplaceDecor = recipient ? decorOf(fireplaces.data, recipient.id) : myDecor
  const stockingColors: Record<string, StockingColor> = Object.fromEntries(Object.entries(fireplaces.data ?? {}).map(([id, d]) => [id, d.stocking]))
  const showEnvelope = composing && (draft.step === 'envelope' || draft.step === 'letter')

  function onStocking(i: number) {
    if (composing) return
    const k = FILL_ORDER.indexOf(i)
    const letter = current[k]
    if (!letter) {
      setHint({ text: current.length ? 'Este calcetín sigue vacío… por ahora.' : 'Todavía no hay cartas. ¡Comparte tu chimenea!', key: Date.now() })
      return
    }
    if (!letter.opened) {
      setHint({ text: `Shhh… se abre ${opensInLabel(openDate, now)} ✶`, key: Date.now() })
      return
    }
    setReader({ start: readable.findIndex((l) => l.id === letter.id) })
  }

  async function onSend() {
    if (!draft.recipient) return
    setSendError(null)
    let photo: Blob | null = null
    try {
      if (draft.photo) photo = await compressCover(draft.photo, 1000, 0.82)
    } catch (e) {
      setSendError(e instanceof ImageError ? e.message : 'No se pudo preparar la foto.')
      return
    }
    send.mutate(
      {
        recipient_id: draft.recipient.id,
        ...draft.design,
        signed_as: draft.signedAs.trim(),
        body: draft.body.trim(),
        photo,
        audio: draft.extra === 'voice' ? draft.audio : null,
        song_title: draft.extra === 'song' ? draft.songTitle : null,
        song_artist: draft.extra === 'song' ? draft.songArtist : null,
      },
      {
        onSuccess: () => {
          setFlying(true)
          window.setTimeout(() => {
            setFlying(false)
            update({ step: 'sent' })
          }, 1300)
        },
        onError: (e) => {
          const msg = e instanceof Error ? e.message : ''
          setSendError(
            /temporada/i.test(msg) ? 'La temporada de cartas ya cerró.'
              : /activa/i.test(msg) ? 'Esa persona ya no está activa en el club.'
              : 'No se pudo dejar la carta. Revisa tu conexión e inténtalo otra vez.',
          )
        },
      },
    )
  }

  const sceneLetters = composing ? (draft.step === 'sent' ? [draft.design] : []) : current

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_25rem]">
        {/* Escena */}
        <div className={cn('relative overflow-hidden rounded-[2rem] border border-line shadow-soft', showEnvelope && 'max-lg:sticky max-lg:top-14 max-lg:z-20')}
          style={{ background: resolved === 'dark' ? 'radial-gradient(120% 90% at 50% 30%, #2b2520 0%, #15120f 70%)' : 'radial-gradient(120% 90% at 50% 25%, #fbf5ea 0%, #efe3cf 70%)' }}>
          <SnowLayer count={30} className={resolved === 'dark' ? 'opacity-90' : 'opacity-100 [&>span]:bg-[#e9dcc6]'} />
          <div className="relative px-2 pb-2 pt-4 sm:px-6 sm:pt-6">
            <FireplaceScene
              stockingColor={sceneDecor.stocking}
              wall={sceneDecor.wall}
              rug={sceneDecor.rug}
              lights={sceneDecor.lights}
              ownerName={recipient ? firstName(recipient.full_name) : firstName(profile.full_name)}
              year={season}
              letters={sceneLetters}
              clearTable={showEnvelope || flying}
              night={resolved === 'dark'}
              onStockingClick={composing ? undefined : onStocking}
            >
              {/* Sobre sobre la mesa mientras se diseña; al mandarlo vuela al calcetín. */}
              <AnimatePresence>
                {(showEnvelope || flying) && (
                  <motion.div
                    key="preview"
                    className="pointer-events-none absolute left-1/2"
                    style={{ width: `${{ classic: 25, square: 18.5, long: 31, postcard: 25 }[draft.design.shape]}%` }}
                    initial={{ opacity: 0, x: '-50%', top: `${TABLE_Y + 8}%`, y: '-90%', scale: 0.8 }}
                    animate={flying
                      ? { opacity: [1, 1, 0], top: [`${TABLE_Y}%`, '30%', '40%'], scale: [1, 0.45, 0.2], rotate: [0, -8, -12], x: '-50%', y: '-90%' }
                      : { opacity: 1, top: `${TABLE_Y}%`, scale: 1, rotate: 0, x: '-50%', y: '-90%' }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={flying ? { duration: 1.2, times: [0, 0.6, 1], ease: 'easeInOut' } : { type: 'spring', stiffness: 160, damping: 18 }}
                  >
                    <motion.div key={`${draft.design.shape}-${draft.design.paper}-${draft.design.color}-${draft.design.seal}`} initial={{ scale: 0.96, rotate: -2 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
                      <Envelope design={draft.design} className="w-full drop-shadow-xl" />
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
              <AnimatePresence>
                {hint && (
                  <motion.p
                    key={hint.key}
                    initial={{ opacity: 0, y: 8, x: '-50%' }}
                    animate={{ opacity: 1, y: 0, x: '-50%' }}
                    exit={{ opacity: 0, y: -6, x: '-50%' }}
                    className="pointer-events-none absolute left-1/2 top-[3%] whitespace-nowrap rounded-full bg-[#2a1d14]/85 px-4 py-2 text-sm font-medium text-[#fbf3e4] shadow-lift backdrop-blur"
                  >
                    {hint.text}
                  </motion.p>
                )}
              </AnimatePresence>
            </FireplaceScene>
          </div>
        </div>

        {/* Panel */}
        <div className="lg:sticky lg:top-8 lg:flex lg:max-h-[calc(100dvh-4rem)] lg:flex-col">
          {view === 'compose' ? (
            <LetterComposer
              draft={draft}
              update={update}
              myId={profile.id}
              members={members.data}
              membersLoading={members.isLoading}
              stockingColors={stockingColors}
              openDate={openDate}
              opened={opened}
              sending={send.isPending || flying}
              error={sendError}
              onSend={() => void onSend()}
              onClose={() => setView('home')}
              onAnother={() => startCompose(null)}
            />
          ) : view === 'customize' ? (
            <PanelShell
              title="Tu chimenea"
              subtitle="Así la verán quienes te escriban"
              onClose={() => setView('home')}
              footer={
                <button type="button" onClick={() => setView('home')} className="min-h-13 w-full rounded-full bg-forest px-6 py-3.5 font-medium text-forest-ink shadow-soft transition hover:brightness-110">
                  Listo
                </button>
              }
            >
              <section>
                <OptionLabel right={STOCKING_COLORS.find((c) => c.key === myDecor.stocking)?.label}>Color de los calcetines</OptionLabel>
                <div className="flex flex-wrap gap-1">
                  {STOCKING_COLORS.map((c) => (
                    <Swatch key={c.key} hex={c.hex} label={c.label} active={myDecor.stocking === c.key} onClick={() => saveDecor.mutate({ stocking: c.key })} />
                  ))}
                </div>
              </section>
              <section>
                <OptionLabel right={WALL_COLORS.find((c) => c.key === myDecor.wall)?.label}>Pared</OptionLabel>
                <div className="flex flex-wrap gap-1">
                  {WALL_COLORS.map((c) => (
                    <Swatch key={c.key} hex={c.swatch} label={c.label} active={myDecor.wall === c.key} onClick={() => saveDecor.mutate({ wall: c.key })}
                      background={`repeating-linear-gradient(90deg, transparent 0 6px, rgb(0 0 0 / 0.12) 6px 7px, rgb(255 255 255 / 0.35) 7px 8px), ${c.swatch}`} />
                  ))}
                </div>
              </section>
              <section>
                <OptionLabel right={RUG_COLORS.find((c) => c.key === myDecor.rug)?.label}>Alfombra</OptionLabel>
                <div className="flex flex-wrap gap-1">
                  {RUG_COLORS.map((c) => (
                    <Swatch key={c.key} hex={c.swatch} label={c.label} active={myDecor.rug === c.key} onClick={() => saveDecor.mutate({ rug: c.key })}
                      background={`repeating-linear-gradient(0deg, transparent 0 5px, rgb(0 0 0 / 0.3) 5px 9px), repeating-linear-gradient(90deg, transparent 0 5px, rgb(0 0 0 / 0.3) 5px 9px), linear-gradient(90deg, transparent 0 46%, rgb(242 201 76 / 0.8) 46% 54%, transparent 54%), ${c.swatch}`} />
                  ))}
                </div>
              </section>
              <section>
                <OptionLabel>Foquitos</OptionLabel>
                <div className="grid grid-cols-2 gap-2">
                  {LIGHT_STYLES.map((l) => {
                    const active = myDecor.lights === l.key
                    return (
                      <button key={l.key} type="button" aria-pressed={active} onClick={() => saveDecor.mutate({ lights: l.key })}
                        className={cn('rounded-2xl border px-4 py-3 text-left transition active:scale-[0.98]',
                          active ? 'border-forest bg-forest text-forest-ink shadow-soft' : 'border-transparent bg-sunken text-ink hover:border-line')}>
                        <span className="block font-medium">{l.label}</span>
                        <span className="mt-1.5 flex gap-1.5" aria-hidden>
                          {l.colors.slice(0, 5).map((c, i) => (
                            <span key={i} className="size-2.5 rounded-full" style={{ backgroundColor: c, boxShadow: `0 0 6px 1px ${c}` }} />
                          ))}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </section>
              {saveDecor.isError && <p className="text-sm text-danger">No se pudo guardar el cambio. Revisa tu conexión.</p>}
              <p className="text-sm text-ink-soft">
                Tus cartas llegan a tus calcetines. Nadie, ni tú, puede leerlas ni saber quién las mandó antes del {formatLongDate(openDate)}.
              </p>
            </PanelShell>
          ) : (
            <HomePanel
              loading={inbox.isLoading}
              error={inbox.isError}
              onRetry={() => void inbox.refetch()}
              count={current.length}
              readableCount={readable.length}
              opened={mineOpen}
              writing={writing}
              openDate={openDate}
              now={now}
              season={season}
              username={profile.username}
              sent={sent.data ?? []}
              pastCount={past.length}
              onOpen={() => setReader({ start: 0 })}
              onOpenPast={() => setReader({ start: 0, past: true })}
              onCompose={() => startCompose(null)}
              onCustomize={() => setView('customize')}
            />
          )}
        </div>
      </div>

      {reader && (reader.past ? past : readable).length > 0 && (
        <LetterReader letters={reader.past ? past : readable} start={Math.max(0, reader.start)} onClose={() => setReader(null)} />
      )}
    </div>
  )
}

function Countdown({ target, now }: { target: Date; now: Date }) {
  const c = countdownTo(target, now)
  const cells: [number, string][] = [[c.days, c.days === 1 ? 'día' : 'días'], [c.hours, 'horas'], [c.minutes, 'min'], [c.seconds, 'seg']]
  return (
    <div className="grid grid-cols-4 gap-2" aria-label={`Faltan ${c.days} días y ${c.hours} horas`}>
      {cells.map(([n, label]) => (
        <div key={label} className="rounded-2xl bg-sunken px-1 py-3 text-center">
          <p className="font-serif text-[1.7rem] leading-none tabular-nums">{String(n).padStart(2, '0')}</p>
          <p className="mt-1 text-xs text-ink-soft">{label}</p>
        </div>
      ))}
    </div>
  )
}

function HomePanel(p: {
  loading: boolean; error: boolean; onRetry: () => void
  count: number; readableCount: number; opened: boolean; writing: boolean; openDate: Date; now: Date; season: number
  username: string | null; sent: SentLetter[]; pastCount: number
  onOpen: () => void; onOpenPast: () => void; onCompose: () => void; onCustomize: () => void
}) {
  const [retire, setRetire] = useState<SentLetter | null>(null)
  const remove = useDeleteLetter()
  const shareText = p.username
    ? `🎄 Déjame una carta en mi chimenea de Páginas Compartidas. Se abre el 31 de diciembre ✨\n${window.location.origin}/chimenea?para=${p.username}`
    : ''

  return (
    <div className="space-y-6 rounded-[1.75rem] border border-line bg-surface p-6 shadow-lift lg:overflow-y-auto">
      <div className="flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f6dcd8] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#a3232c] dark:bg-[#3a2220] dark:text-[#f0a7a0]">
          <Sparkles className="size-3.5" aria-hidden /> Navidad {p.season}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-forest">
          {p.opened ? <MailOpen className="size-3.5" aria-hidden /> : <Lock className="size-3.5" aria-hidden />}
          {p.opened ? 'Ya se pueden abrir' : 'Se abren el 31 de dic'}
        </span>
      </div>

      {p.loading ? (
        <div className="grid place-items-center py-10"><Spinner className="size-6" /></div>
      ) : p.error ? (
        <ErrorState onRetry={p.onRetry} />
      ) : (
        <>
          <div>
            <h1 className="font-serif text-[2.5rem] font-semibold italic leading-[1.02] tracking-tight">
              {p.count > 0 ? 'Alguien tiene algo para ti.' : 'Tu chimenea está encendida.'}
            </h1>
            <p className="mt-3 font-medium">
              {p.count > 0 ? `${plural(p.count, 'carta', 'cartas')} en tu chimenea` : 'Aún no hay cartas en tus calcetines'}
            </p>
            <p className="text-sm text-ink-soft">
              {p.count === 0
                ? 'Cuando alguien del club te escriba, su sobre aparecerá aquí.'
                : p.opened
                  ? 'Ya puedes descubrir qué te dejaron.'
                  : 'Toca un calcetín… pero no se abren hasta el 31 de diciembre.'}
            </p>
          </div>

          {!p.opened && <Countdown target={p.openDate} now={p.now} />}

          <div className="flex flex-col gap-2.5">
            {p.opened && p.readableCount > 0 ? (
              <button type="button" onClick={p.onOpen} className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-[#e2612f] px-6 py-3.5 text-[1.02rem] font-medium text-white shadow-soft transition hover:brightness-110 active:scale-[0.99]">
                <Gift className="size-5" aria-hidden /> Abrir mis cartas
              </button>
            ) : null}
            {p.writing && (
              <button type="button" onClick={p.onCompose} className={cn(
                'inline-flex min-h-13 items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[1.02rem] font-medium shadow-soft transition hover:brightness-110 active:scale-[0.99]',
                p.opened && p.readableCount > 0 ? 'border border-line bg-surface text-ink hover:bg-sunken' : 'bg-[#e2612f] text-white',
              )}>
                <PenLine className="size-5" aria-hidden /> Mandar una carta
              </button>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={p.onCustomize} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-medium transition hover:bg-sunken">
                <Palette className="size-4" aria-hidden /> Personalizar
              </button>
              {shareText && p.writing && <ShareButton text={shareText} label="Pedir cartas" className="min-h-11" />}
            </div>
            {p.pastCount > 0 && (
              <button type="button" onClick={p.onOpenPast} className="min-h-10 text-left text-sm text-forest underline underline-offset-4">
                Releer cartas de años anteriores ({p.pastCount})
              </button>
            )}
          </div>
        </>
      )}

      {p.sent.length > 0 && (
        <section className="space-y-3 border-t border-line pt-5">
          <h2 className="font-serif text-xl">Cartas que mandaste</h2>
          <ul className="space-y-2">
            {p.sent.map((l) => {
              const sealed = new Date(l.open_at) > p.now
              return (
                <li key={l.id} className="flex items-center gap-3 rounded-2xl bg-sunken/70 p-2.5">
                  <Envelope design={l} className="w-14 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">Para {l.recipient ? firstName(l.recipient.full_name) : 'alguien'}</p>
                    <p className="text-xs text-ink-soft">{sealed ? `Sellada · se abre ${opensInLabel(new Date(l.open_at), p.now)}` : 'Ya la puede leer'}</p>
                  </div>
                  {sealed && (
                    <button type="button" aria-label="Retirar carta" onClick={() => setRetire(l)} className="grid size-10 place-items-center rounded-full text-ink-soft transition hover:bg-danger-soft hover:text-danger">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={Boolean(retire)}
        title="¿Retirar esta carta?"
        description="Se saca de la chimenea antes de que la abran. No se puede deshacer."
        confirmLabel="Retirar"
        tone="danger"
        loading={remove.isPending}
        onCancel={() => setRetire(null)}
        onConfirm={() => retire && remove.mutate(retire, { onSuccess: () => setRetire(null) })}
      />
    </div>
  )
}
