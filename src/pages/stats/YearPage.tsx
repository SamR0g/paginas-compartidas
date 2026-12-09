import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { animate, motion, useInView, useReducedMotion } from 'motion/react'
import { ArrowDown, RotateCcw, X } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/States'
import { BookCover } from '@/features/library/components/BookCover'
import { useClubStats } from '@/features/stats/hooks'
import { buildSlides, type Slide } from '@/features/stats/wrapped'
import { todayISO } from '@/utils/format'
import { cn } from '@/utils/cn'

const TONES: Record<Slide['tone'], string> = {
  forest: 'bg-[radial-gradient(120%_90%_at_20%_0%,#2f6b52_0%,#18332a_55%,#0d1b16_100%)]',
  bronze: 'bg-[radial-gradient(120%_90%_at_80%_0%,#d9a35c_0%,#9a6430_55%,#5a3615_100%)]',
  night: 'bg-[radial-gradient(120%_90%_at_50%_0%,#2a3550_0%,#151b2e_60%,#0a0d18_100%)]',
  sage: 'bg-[radial-gradient(120%_90%_at_10%_100%,#6f8f7a_0%,#2f4a3b_60%,#16261e_100%)]',
}

/** Cifra que cuenta desde 0 cuando la diapositiva entra en pantalla. */
function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { amount: 0.6 })
  const reduce = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!inView || reduce) {
      el.textContent = to.toLocaleString('es-MX')
      return
    }
    const controls = animate(0, to, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        el.textContent = Math.round(v).toLocaleString('es-MX')
      },
    })
    return () => controls.stop()
  }, [inView, to, reduce])
  return <span ref={ref}>0</span>
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } } }
const rise = { hidden: { opacity: 0, y: 36, filter: 'blur(8px)' }, show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const } } }

function SlideView({ slide, index }: { slide: Slide; index: number }) {
  const long = slide.title.length > 22
  return (
    <section
      data-slide={index}
      className={cn('relative flex h-full w-full shrink-0 snap-start snap-always items-center justify-center overflow-hidden text-[#fffcf5]', TONES[slide.tone])}
    >
      {/* Orbes de luz que flotan lento al fondo */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute -left-24 top-1/4 size-80 rounded-full bg-white/10 blur-3xl"
        animate={{ x: [0, 60, 0], y: [0, -40, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.span
        aria-hidden
        className="pointer-events-none absolute -right-20 bottom-10 size-96 rounded-full bg-black/20 blur-3xl"
        animate={{ x: [0, -50, 0], y: [0, 50, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="relative flex max-w-2xl flex-col items-center gap-6 px-8 text-center"
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ amount: 0.55 }}
      >
        <motion.p variants={rise} className="text-xs font-semibold uppercase tracking-[0.3em] text-[#e9c48a]">
          {slide.eyebrow}
        </motion.p>
        {slide.cover !== undefined && (
          <motion.div variants={{ hidden: { opacity: 0, scale: 0.7, rotate: -8 }, show: { opacity: 1, scale: 1, rotate: -3, transition: { type: 'spring', stiffness: 120, damping: 14 } } }}>
            <BookCover title={slide.coverTitle ?? ''} url={slide.cover} className="w-40 shadow-2xl ring-4 ring-white/10 sm:w-48" />
          </motion.div>
        )}
        {slide.count !== undefined && (
          <motion.p variants={rise} className="font-serif text-[5.5rem] font-semibold leading-none tabular-nums sm:text-[8rem]">
            <CountUp to={slide.count} />
          </motion.p>
        )}
        <motion.h2 variants={rise} className={cn('font-serif leading-[1.05]', slide.count !== undefined ? 'text-4xl sm:text-5xl' : long ? 'text-4xl sm:text-6xl' : 'text-5xl sm:text-7xl')}>
          {slide.title}
        </motion.h2>
        {slide.text && (
          <motion.p variants={rise} className="max-w-md text-lg text-white/75">
            {slide.text}
          </motion.p>
        )}
      </motion.div>
    </section>
  )
}

/** "Nuestro año entre páginas": historia a pantalla completa con scroll vertical, cifras animadas y fondos en movimiento. */
export function YearPage() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const current = Number(todayISO().slice(0, 4))
  const year = Number(params.get('y')) || current
  const stats = useClubStats(year)
  const slides = useMemo(() => (stats.data ? buildSlides(stats.data) : []), [stats.data])
  const scroller = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const last = slides.length - 1

  const go = (i: number) => {
    const el = scroller.current
    if (el) el.scrollTo({ top: Math.max(0, Math.min(last, i)) * el.clientHeight, behavior: 'smooth' })
  }

  // La diapositiva activa se deduce del scroll.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const onScroll = () => setActive(Math.round(el.scrollTop / Math.max(1, el.clientHeight)))
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [slides.length])

  // Teclado: flechas, espacio y Esc.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') nav('/estadisticas')
      else if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)) (e.preventDefault(), go(active + 1))
      else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) (e.preventDefault(), go(active - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Bloquea el scroll de la página de fondo mientras está abierta.
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const body = (
    <motion.div
      className="fixed inset-0 z-[200] bg-[#0d1b16]"
      role="dialog"
      aria-modal="true"
      aria-label={`Nuestro año entre páginas ${year}`}
      initial={{ opacity: 0, clipPath: 'circle(0% at 50% 100%)' }}
      animate={{ opacity: 1, clipPath: 'circle(150% at 50% 100%)' }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      {stats.isLoading ? (
        <div className="grid h-full place-items-center text-white"><Spinner /></div>
      ) : stats.isError || slides.length === 0 ? (
        <div className="grid h-full place-items-center p-6"><ErrorState onRetry={() => stats.refetch()} /></div>
      ) : (
        <>
          <div ref={scroller} className="flex h-full snap-y snap-mandatory flex-col overflow-y-auto overscroll-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {slides.map((s, i) => (
              <div key={i} className="h-full w-full shrink-0">
                <SlideView slide={s} index={i} />
              </div>
            ))}
          </div>

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-1.5 p-4">
            {slides.map((_, k) => (
              <span key={k} className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
                <span className={cn('block h-full rounded-full bg-[#e9c48a] transition-all duration-500', k <= active ? 'w-full' : 'w-0')} />
              </span>
            ))}
            <button
              type="button"
              aria-label="Cerrar"
              onClick={() => nav('/estadisticas')}
              className="pointer-events-auto ml-2 grid size-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>

          <div className="absolute inset-x-0 bottom-0 flex justify-center p-6">
            {active >= last ? (
              <div className="flex gap-3">
                <button type="button" onClick={() => go(0)} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white/10 px-5 font-medium text-white backdrop-blur transition hover:bg-white/20">
                  <RotateCcw className="size-4" aria-hidden /> Ver de nuevo
                </button>
                <Link to="/estadisticas" className="inline-flex min-h-12 items-center rounded-full bg-[#e9c48a] px-6 font-semibold text-[#2a1a08] transition hover:brightness-110">
                  Ver estadísticas
                </Link>
              </div>
            ) : (
              <motion.button
                type="button"
                onClick={() => go(active + 1)}
                animate={{ y: [0, 6, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white/15 px-6 font-medium text-white backdrop-blur transition hover:bg-white/25"
              >
                Siguiente <ArrowDown className="size-4" aria-hidden />
              </motion.button>
            )}
          </div>
        </>
      )}
    </motion.div>
  )

  // Portal al <body>: cubre el menú lateral y la barra inferior.
  return createPortal(body, document.body)
}
