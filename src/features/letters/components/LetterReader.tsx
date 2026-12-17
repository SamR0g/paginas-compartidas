import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatLongDate } from '@/utils/format'
import type { InboxLetter } from '../api'
import { useAttachmentUrl, useDeleteLetter } from '../hooks'
import { Envelope } from './Envelope'
import { Polaroid, SongCard, VoicePlayer } from './LetterParts'

type Phase = 'envelope' | 'opening' | 'letter'

/** Lector de cartas: primero el sobre sellado; al tocarlo se rompe el sello, se abre la solapa y sale la carta. */
export function LetterReader({ letters, start, onClose }: { letters: InboxLetter[]; start: number; onClose: () => void }) {
  const [index, setIndex] = useState(start)
  const [seen, setSeen] = useState<Set<string>>(() => new Set())
  const [phase, setPhase] = useState<Phase>('envelope')
  const [zoom, setZoom] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const remove = useDeleteLetter()
  const letter = letters[Math.min(index, letters.length - 1)]

  useEffect(() => {
    if (!letter) return
    setPhase(seen.has(letter.id) ? 'letter' : 'envelope')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letter?.id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') (zoom ? setZoom(false) : onClose())
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(letters.length - 1, i + 1))
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1))
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [letters.length, onClose, zoom])

  const photo = useAttachmentUrl(letter?.photo_path)
  const audio = useAttachmentUrl(letter?.audio_path)

  if (!letter) return null

  function open() {
    if (phase !== 'envelope') return
    setPhase('opening')
    window.setTimeout(() => {
      setSeen((s) => new Set(s).add(letter!.id))
      setPhase('letter')
    }, 900)
  }

  const from = letter.signed_as ?? letter.sender_name ?? 'Alguien'

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#120d0a]/70 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Tus cartas">
      <div className="flex items-center justify-end p-3 sm:p-5">
        <button type="button" onClick={onClose} aria-label="Cerrar" className="grid size-11 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25">
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
        <AnimatePresence mode="wait">
          {phase !== 'letter' ? (
            <motion.div
              key={`env-${letter.id}`}
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -40, scale: 1.05, transition: { duration: 0.22 } }}
              transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
              className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center gap-6 py-6 text-center"
            >
              <p className="font-serif text-2xl italic text-white/90">Alguien del club te escribió</p>
              <button type="button" onClick={open} aria-label="Abrir el sobre" className="relative isolate w-full max-w-sm">
                {/* La hoja sale por detrás del sobre, por arriba. */}
                {phase === 'opening' && (
                  <motion.div
                    initial={{ top: '42%', opacity: 0 }}
                    animate={{ top: '-6%', opacity: 1 }}
                    transition={{ delay: 0.3, duration: 0.6, ease: 'easeOut' }}
                    className="letter-paper absolute inset-x-[14%] -z-10 h-[62%] rounded-sm shadow-lift"
                  />
                )}
                <motion.div
                  animate={phase === 'envelope' ? { rotate: [0, -2, 2, -1, 0], y: [0, -4, 0] } : { y: 0 }}
                  transition={phase === 'envelope' ? { duration: 2.4, repeat: Infinity, repeatDelay: 0.6, ease: 'easeInOut' } : { duration: 0.2 }}
                >
                  <Envelope design={letter} open={phase === 'opening'} reserveFlap className="w-full drop-shadow-2xl" />
                </motion.div>
              </button>
              <button type="button" onClick={open} className="min-h-12 rounded-full bg-[#e2612f] px-8 font-medium text-white shadow-lift transition hover:brightness-110 active:scale-95">
                Romper el sello
              </button>
            </motion.div>
          ) : (
            <motion.article
              key={`letter-${letter.id}`}
              initial={{ opacity: 0, y: 60, rotate: -1.5, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, y: -30 }}
              transition={{ duration: 0.55, ease: [0.2, 0.7, 0.2, 1] }}
              className="letter-paper relative mx-auto my-2 max-w-2xl rounded-[3px] py-8 pl-14 pr-5 text-[#2a2722] shadow-[0_30px_80px_-20px_rgb(0_0_0/0.55)] sm:pl-16 sm:pr-10"
              style={{ ['--lines-y' as string]: '1.55rem' }}
            >
              {letter.photo_path && <Polaroid url={photo} onOpen={() => setZoom(true)} className="float-right mb-4 ml-4 w-32 sm:w-48" />}
              <div className="font-hand letter-lines whitespace-pre-line break-words text-[1.5rem] sm:text-[1.7rem]">{letter.body}</div>
              <div className="clear-both" />
              {letter.song_title && <div className="mt-6"><SongCard title={letter.song_title} artist={letter.song_artist} /></div>}
              {letter.audio_path && <div className="mt-6"><VoicePlayer url={audio} from={from} /></div>}
              <p className="font-hand mt-6 text-right text-[2rem] leading-none">— {from}</p>
              <p className="mt-2 text-right text-sm text-[#7a746a]">{formatLongDate(letter.created_at)}</p>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
                <button type="button" onClick={() => setConfirm(true)} className="min-h-10 text-[#b23a2c] underline underline-offset-4">
                  Borrar esta carta
                </button>
                {letter.sender_username && (
                  <Link to={`/u/${letter.sender_username}`} onClick={onClose} className="min-h-10 content-center text-[#24473a] underline underline-offset-4">
                    Ver perfil de {letter.sender_name}
                  </Link>
                )}
              </div>
            </motion.article>
          )}
        </AnimatePresence>
      </div>

      {letters.length > 1 && (
        <div className="pb-safe flex items-center justify-center gap-4 p-4">
          <button type="button" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#f6f0e6] px-6 font-medium text-[#2a2722] shadow-soft transition disabled:opacity-40">
            <ArrowLeft className="size-4" aria-hidden /> Anterior
          </button>
          <span className="min-w-12 text-center font-medium tabular-nums text-white">{index + 1} / {letters.length}</span>
          <button type="button" disabled={index === letters.length - 1} onClick={() => setIndex((i) => i + 1)}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#f6f0e6] px-6 font-medium text-[#2a2722] shadow-soft transition disabled:opacity-40">
            Siguiente <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      )}

      {zoom && photo && (
        <button type="button" onClick={() => setZoom(false)} aria-label="Cerrar foto" className="fixed inset-0 z-[60] grid place-items-center bg-black/85 p-4">
          <img src={photo} alt="Foto de la carta" className="max-h-full max-w-full rounded-md" />
        </button>
      )}

      <ConfirmDialog
        open={confirm}
        title="¿Borrar esta carta?"
        description="Desaparece de tu chimenea para siempre, con su foto o nota de voz."
        confirmLabel="Borrar"
        tone="danger"
        loading={remove.isPending}
        onCancel={() => setConfirm(false)}
        onConfirm={() =>
          remove.mutate(letter, {
            onSuccess: () => {
              setConfirm(false)
              if (letters.length <= 1) onClose()
              else setIndex((i) => Math.max(0, Math.min(i, letters.length - 2)))
            },
          })
        }
      />
    </div>
  )
}
