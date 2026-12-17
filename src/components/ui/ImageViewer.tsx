import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react'
import { DownloadImageButton } from '@/components/ui/DownloadImageButton'

const MAX_SCALE = 5
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

interface Props {
  images: string[]
  index: number
  onIndexChange?: (i: number) => void
  onClose: () => void
  /** Nombre base del archivo al descargar. */
  name?: string
  /** Botones extra junto a descargar/cerrar (p. ej. eliminar). */
  actions?: React.ReactNode
  caption?: React.ReactNode
}

/**
 * Visor de imágenes en pantalla completa: flechas y deslizar para pasar a la siguiente,
 * zoom con pellizco, rueda, doble toque o botones, y arrastrar para mover una imagen ampliada.
 */
export function ImageViewer({ images, index, onIndexChange, onClose, name, actions, caption }: Props) {
  const [scale, setScale] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const stage = useRef<HTMLDivElement>(null)
  const img = useRef<HTMLImageElement>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef({ startDist: 0, startScale: 1, startPos: { x: 0, y: 0 }, startPoint: { x: 0, y: 0 }, moved: 0, lastTap: 0 })
  const live = useRef({ scale: 1, pos: { x: 0, y: 0 } })
  live.current = { scale, pos }
  const count = images.length
  const url = images[index]

  const limit = useCallback((s: number) => {
    const w = img.current?.offsetWidth ?? 0
    const h = img.current?.offsetHeight ?? 0
    return { x: ((s - 1) * w) / 2, y: ((s - 1) * h) / 2 }
  }, [])

  const apply = useCallback((s: number, p: { x: number; y: number }) => {
    const ns = clamp(s, 1, MAX_SCALE)
    const lim = limit(ns)
    setScale(ns)
    setPos(ns === 1 ? { x: 0, y: 0 } : { x: clamp(p.x, -lim.x, lim.x), y: clamp(p.y, -lim.y, lim.y) })
  }, [limit])

  const go = useCallback((delta: number) => {
    if (count < 2 || !onIndexChange) return
    onIndexChange((index + delta + count) % count)
  }, [count, index, onIndexChange])

  // Al cambiar de imagen se reinicia el zoom.
  useEffect(() => { setScale(1); setPos({ x: 0, y: 0 }) }, [index])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight' && live.current.scale === 1) go(1)
      else if (e.key === 'ArrowLeft' && live.current.scale === 1) go(-1)
      else if (e.key === '+' || e.key === '=') apply(live.current.scale + 0.5, live.current.pos)
      else if (e.key === '-') apply(live.current.scale - 0.5, live.current.pos)
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [apply, go, onClose])

  // La rueda del ratón hace zoom (listener no pasivo para poder evitar el scroll de la página).
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      apply(live.current.scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), live.current.pos)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [apply])

  const dist = () => {
    const [a, b] = [...pointers.current.values()]
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }

  function onPointerDown(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture.current
    g.startPoint = { x: e.clientX, y: e.clientY }
    g.startPos = live.current.pos
    g.moved = 0
    if (pointers.current.size === 2) { g.startDist = dist(); g.startScale = live.current.scale }
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture.current
    if (pointers.current.size >= 2 && g.startDist > 0) {
      apply(g.startScale * (dist() / g.startDist), live.current.pos)
      g.moved = 99
      return
    }
    const dx = e.clientX - g.startPoint.x
    const dy = e.clientY - g.startPoint.y
    g.moved = Math.max(g.moved, Math.hypot(dx, dy))
    if (live.current.scale > 1) apply(live.current.scale, { x: g.startPos.x + dx, y: g.startPos.y + dy })
  }

  function onPointerUp(e: React.PointerEvent) {
    const g = gesture.current
    const wasSingle = pointers.current.size === 1
    pointers.current.delete(e.pointerId)
    if (pointers.current.size === 1) {
      // Al soltar un dedo del pellizco, el otro sigue moviendo desde su posición actual.
      const rest = [...pointers.current.values()][0]!
      g.startPoint = rest
      g.startPos = live.current.pos
      g.startDist = 0
    }
    if (!wasSingle) return
    const dx = e.clientX - g.startPoint.x
    const dy = e.clientY - g.startPoint.y
    // Deslizar hacia los lados solo cambia de imagen si no hay zoom.
    if (live.current.scale === 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      go(dx < 0 ? 1 : -1)
      g.lastTap = 0
      return
    }
    if (g.moved < 8) {
      const now = Date.now()
      if (now - g.lastTap < 300) {
        // Doble toque: alterna entre ajustada y ampliada.
        apply(live.current.scale > 1 ? 1 : 2.5, { x: 0, y: 0 })
        g.lastTap = 0
      } else {
        g.lastTap = now
        // Un toque en el fondo (fuera de la imagen) cierra.
        if (e.target === e.currentTarget) onClose()
      }
    }
  }

  const btn = 'grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-40'

  return (
    <div className="fixed inset-0 z-[150] bg-black/90" role="dialog" aria-modal="true" aria-label="Visor de imágenes">
      <div
        ref={stage}
        className="absolute inset-0 grid select-none place-items-center overflow-hidden"
        style={{ touchAction: 'none', cursor: scale > 1 ? 'grab' : 'default' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {url && (
          <img
            ref={img}
            src={url}
            alt={`Imagen ${index + 1} de ${count}`}
            draggable={false}
            className="max-h-[82vh] max-w-[96vw] rounded-lg object-contain transition-transform duration-100 ease-out"
            style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})` }}
          />
        )}
      </div>

      <div className="absolute right-4 top-4 flex gap-2">
        {url && <DownloadImageButton url={url} name={name ?? 'imagen'} />}
        {actions}
        <button type="button" aria-label="Cerrar" onClick={onClose} className={btn}><X className="size-5" aria-hidden /></button>
      </div>

      {count > 1 && (
        <>
          <button type="button" aria-label="Imagen anterior" onClick={() => go(-1)} className={`${btn} absolute left-3 top-1/2 -translate-y-1/2`}><ChevronLeft className="size-6" aria-hidden /></button>
          <button type="button" aria-label="Imagen siguiente" onClick={() => go(1)} className={`${btn} absolute right-3 top-1/2 -translate-y-1/2`}><ChevronRight className="size-6" aria-hidden /></button>
        </>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex flex-col items-center gap-2 px-4 text-white">
        {caption && <div className="pointer-events-auto text-center text-sm text-white/80">{caption}</div>}
        <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-white/15 px-2 py-1 backdrop-blur">
          <button type="button" aria-label="Alejar" disabled={scale <= 1} onClick={() => apply(scale - 0.5, pos)} className="grid size-9 place-items-center rounded-full hover:bg-white/20 disabled:opacity-40"><Minus className="size-4" aria-hidden /></button>
          <span className="min-w-[3.5rem] text-center text-sm tabular-nums">{count > 1 ? `${index + 1} / ${count}` : `${Math.round(scale * 100)}%`}</span>
          <button type="button" aria-label="Acercar" disabled={scale >= MAX_SCALE} onClick={() => apply(scale + 0.5, pos)} className="grid size-9 place-items-center rounded-full hover:bg-white/20 disabled:opacity-40"><Plus className="size-4" aria-hidden /></button>
        </div>
      </div>
    </div>
  )
}
