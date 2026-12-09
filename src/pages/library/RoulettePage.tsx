import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Dices } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/providers/AuthProvider'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { BookCover } from '@/features/library/components/BookCover'
import { useCatalog, useMyShelf } from '@/features/library/hooks'
import { roulettePool, spinDelays, type RouletteSource } from '@/features/library/roulette'
import { cn } from '@/utils/cn'
import type { Book } from '@/types'

/** Ruleta de lectura: elige por ti tu próximo libro. */
export function RoulettePage() {
  const { profile } = useAuth()
  const shelf = useMyShelf(profile?.id ?? '')
  const catalog = useCatalog('')
  const [source, setSource] = useState<RouletteSource>('pending')
  const [shown, setShown] = useState<Book | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [winner, setWinner] = useState<Book | null>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const pool = roulettePool(source, catalog.data ?? [], shelf.data ?? [])

  const spin = () => {
    if (pool.length === 0 || spinning) return
    setWinner(null)
    setSpinning(true)
    const final = pool[Math.floor(Math.random() * pool.length)]!
    const delays = spinDelays()
    let t = 0
    delays.forEach((d, i) => {
      t += d
      const last = i === delays.length - 1
      timers.current.push(
        window.setTimeout(() => {
          setShown(last ? final : pool[Math.floor(Math.random() * pool.length)]!)
          if (last) {
            setSpinning(false)
            setWinner(final)
          }
        }, t),
      )
    })
  }

  if (!profile) return null
  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Biblioteca</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Ruleta de lectura</h1>
        <p className="mt-2 text-ink-soft">¿No sabes qué leer? Deja que la suerte elija.</p>
      </header>

      <div className="flex gap-1 self-start rounded-full bg-sunken p-1 text-sm" role="group" aria-label="Origen de la ruleta">
        {([['pending', 'Mis pendientes'], ['catalog', 'Todo el catálogo']] as const).map(([k, label]) => (
          <button key={k} type="button" aria-pressed={source === k} disabled={spinning} onClick={() => { setSource(k); setShown(null); setWinner(null) }}
            className={cn('min-h-10 flex-1 rounded-full px-4 font-medium', source === k ? 'bg-surface shadow-soft' : 'text-ink-soft')}>
            {label}
          </button>
        ))}
      </div>

      {shelf.isLoading || catalog.isLoading ? (
        <Spinner />
      ) : pool.length === 0 ? (
        <EmptyState
          title={source === 'pending' ? 'No tienes libros pendientes' : 'No hay libros nuevos para ti'}
          description={source === 'pending' ? 'Marca libros como «Quiero leer» en la biblioteca, o prueba con todo el catálogo.' : 'Ya leíste o estás leyendo todo el catálogo.'}
        />
      ) : (
        <div className="flex flex-col items-center gap-6 rounded-card border border-line bg-surface p-8 shadow-soft">
          <div className="relative h-72 w-48">
            <AnimatePresence mode="popLayout">
              {shown ? (
                <motion.div
                  key={shown.id + (winner ? '-w' : '')}
                  className="absolute inset-0"
                  initial={{ y: -40, opacity: 0, scale: 0.9 }}
                  animate={{ y: 0, opacity: 1, scale: winner ? 1.05 : 1 }}
                  exit={{ y: 40, opacity: 0 }}
                  transition={{ duration: spinning ? 0.12 : 0.4, type: winner ? 'spring' : 'tween', stiffness: 160, damping: 12 }}
                >
                  <BookCover title={shown.title} url={shown.cover_url} className={cn('h-full w-full', winner && 'ring-4 ring-bronze')} />
                </motion.div>
              ) : (
                <div className="absolute inset-0 grid place-items-center rounded-lg border-2 border-dashed border-line text-ink-soft">
                  <Dices className="size-12" aria-hidden />
                </div>
              )}
            </AnimatePresence>
          </div>

          {winner ? (
            <div className="space-y-3 text-center" aria-live="polite">
              <p className="eyebrow">Tu próxima lectura</p>
              <h2 className="text-3xl">{winner.title}</h2>
              <p className="text-ink-soft">{winner.authors.join(', ')}</p>
              <Link to={`/libros/${winner.id}`} className="inline-flex min-h-11 items-center rounded-full bg-forest px-5 font-medium text-forest-ink">
                Ver libro
              </Link>
            </div>
          ) : (
            <p className="text-sm text-ink-soft">{pool.length} {pool.length === 1 ? 'libro' : 'libros'} en la ruleta</p>
          )}

          <Button onClick={spin} loading={spinning}>
            <Dices className="size-4" aria-hidden /> {winner ? 'Girar otra vez' : 'Girar'}
          </Button>
        </div>
      )}
    </div>
  )
}
