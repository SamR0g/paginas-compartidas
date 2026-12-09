import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/States'
import { BookCover } from '@/features/library/components/BookCover'
import { useClubStats } from '@/features/stats/hooks'
import { buildSlides, type Slide } from '@/features/stats/wrapped'
import { todayISO } from '@/utils/format'
import { cn } from '@/utils/cn'

function SlideView({ slide }: { slide: Slide }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-8 text-center">
      <p className="eyebrow text-bronze">{slide.eyebrow}</p>
      {slide.cover !== undefined && <BookCover title={slide.coverTitle ?? ''} url={slide.cover} className="w-36 shadow-lift" />}
      <h2 className="font-serif text-5xl leading-tight sm:text-6xl">{slide.title}</h2>
      {slide.text && <p className="max-w-md text-lg text-ink-soft">{slide.text}</p>}
    </div>
  )
}

/** "Nuestro año entre páginas": el resumen anual del club como diapositivas. */
export function YearPage() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const current = Number(todayISO().slice(0, 4))
  const year = Number(params.get('y')) || current
  const stats = useClubStats(year)
  const slides = useMemo(() => (stats.data ? buildSlides(stats.data) : []), [stats.data])
  const [i, setI] = useState(0)
  const last = slides.length - 1

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-canvas">
      <div className="flex items-center gap-1.5 p-4">
        {slides.map((_, k) => (
          <span key={k} className={cn('h-1 flex-1 rounded-full', k <= i ? 'bg-bronze' : 'bg-line')} />
        ))}
        <button type="button" aria-label="Cerrar" onClick={() => nav('/estadisticas')} className="ml-2 grid size-9 place-items-center rounded-full hover:bg-sunken">
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="min-h-0 flex-1" aria-live="polite">
        {stats.isLoading ? (
          <div className="grid h-full place-items-center"><Spinner /></div>
        ) : stats.isError || !slides[i] ? (
          <div className="p-6"><ErrorState onRetry={() => stats.refetch()} /></div>
        ) : (
          <SlideView key={i} slide={slides[i]!} />
        )}
      </div>
      <div className="flex items-center justify-between p-4">
        <button type="button" onClick={() => setI((n) => Math.max(0, n - 1))} disabled={i === 0} className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 disabled:opacity-30">
          <ArrowLeft className="size-4" aria-hidden /> Anterior
        </button>
        {i >= last ? (
          <Link to="/estadisticas" className="inline-flex min-h-11 items-center rounded-full bg-forest px-5 font-medium text-forest-ink">Ver estadísticas</Link>
        ) : (
          <button type="button" onClick={() => setI((n) => Math.min(last, n + 1))} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 font-medium text-forest-ink">
            Siguiente <ArrowRight className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  )
}
