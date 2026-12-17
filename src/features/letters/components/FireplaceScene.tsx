import { memo, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { cn } from '@/utils/cn'
import {
  colorHex, DEFAULT_DECOR, lightColors, RUG_COLORS, shade, stockingHex, WALL_COLORS,
  type EnvelopeDesign, type LightStyle, type RugColor, type StockingColor, type WallColor,
} from '../options'

/**
 * Sala navideña ilustrada en SVG (sin imágenes): pared con lambrín, ventana nevada, chimenea de ladrillo
 * con fuego animado, guirnalda con foquitos, calcetines, nochebuenas, árbol y mesa de centro sobre un
 * piso redondo tipo diorama. Todo se dibuja en un lienzo de 1000×760; los hijos (`children`) se
 * posicionan encima en porcentajes de ese mismo lienzo.
 */

const W = 1000
const H = 800

// Generador pseudoaleatorio determinista: la escena se ve igual en cada render.
function rng(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Centro de la cubierta de la mesa (en % del lienzo), para poner el sobre encima. */
export const SCENE_TABLE_TOP = { x: 50, y: (524.6 / H) * 100 }

// Posiciones calculadas por scripts/render-scene.py (deben coincidir con /scene/room.webp).
const GARLAND_BULBS: [number, number][] = [[292, 231], [310, 236], [328, 232], [346, 236], [364, 232], [382, 236], [400, 232], [419, 235], [437, 231], [455, 234], [473, 230], [491, 234], [509, 230], [527, 234], [545, 230], [563, 235], [581, 231], [600, 236], [618, 232], [636, 236], [654, 232], [672, 236], [690, 232], [708, 235], [284, 265], [280, 290], [278, 315], [279, 340], [282, 365], [716, 265], [720, 290], [722, 315], [721, 340], [718, 365]]
const TREE_LIGHTS: [number, number][] = [[753, 449], [805, 364], [850, 264], [753, 418], [827, 325], [839, 227], [765, 384], [839, 286], [890, 441], [784, 348], [841, 249], [862, 403], [805, 310], [834, 212], [769, 368], [821, 272], [901, 432], [778, 332], [829, 234], [883, 392], [793, 296], [880, 465], [860, 354], [809, 258], [890, 422], [785, 318], [821, 221], [886, 380], [793, 282], [836, 450], [872, 342], [805, 244], [861, 408], [854, 304]]
const STAR: [number, number] = [824, 166]
const GLASS = { x0: 140, y0: 164, x1: 254, y1: 362 }
const MULLION_X = (GLASS.x0 + GLASS.x1) / 2
const MULLION_Y = 263

// ---------------------------------------------------------------- sala horneada (en canvas, con colores a elegir)

const imageCache = new Map<string, Promise<HTMLImageElement>>()
function loadImage(src: string): Promise<HTMLImageElement> {
  let p = imageCache.get(src)
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => resolve(img)
      img.onerror = () => { imageCache.delete(src); reject(new Error(`No se pudo cargar ${src}`)) }
      img.src = src
    })
    imageCache.set(src, p)
  }
  return p
}

/** Pinta `color` solo donde `mask` es opaca y lo mezcla con el modo indicado (multiply conserva sombras y textura). */
function tint(ctx: CanvasRenderingContext2D, mask: CanvasImageSource, color: string, op: GlobalCompositeOperation, alpha = 1) {
  const { width, height } = ctx.canvas
  const layer = document.createElement('canvas')
  layer.width = width
  layer.height = height
  const l = layer.getContext('2d')
  if (!l) return
  l.fillStyle = color
  l.fillRect(0, 0, width, height)
  l.globalCompositeOperation = 'destination-in'
  l.drawImage(mask, 0, 0, width, height)
  ctx.save()
  ctx.globalCompositeOperation = op
  ctx.globalAlpha = alpha
  ctx.drawImage(layer, 0, 0)
  ctx.restore()
}

const RoomCanvas = memo(function RoomCanvas({ wall, rug, night }: { wall: WallColor; rug: RugColor; night: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let cancelled = false
    const wallTint = WALL_COLORS.find((w) => w.key === wall)?.tint ?? null
    const rugHue = RUG_COLORS.find((r) => r.key === rug)?.hue ?? null
    Promise.all([
      loadImage('/scene/room.webp'),
      wallTint ? loadImage('/scene/mask-wall.webp') : null,
      rugHue ? loadImage('/scene/mask-rug.webp') : null,
    ])
      .then(([room, wallMask, rugMask]) => {
        const canvas = ref.current
        const ctx = canvas?.getContext('2d')
        if (cancelled || !canvas || !ctx) return
        canvas.width = room.naturalWidth
        canvas.height = room.naturalHeight
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(room, 0, 0)
        if (wallMask && wallTint) tint(ctx, wallMask, wallTint, 'multiply')
        if (rugMask && rugHue) tint(ctx, rugMask, rugHue, 'hue')
        if (night) tint(ctx, room, '#0b1430', 'multiply', 0.42)
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [wall, rug, night])
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />
})

// ---------------------------------------------------------------- ventana nevada

const WindowView = memo(function WindowView() {
  const r = rng(5)
  const flakes = Array.from({ length: 30 }, (_, i) => ({ x: GLASS.x0 + 2 + r() * (GLASS.x1 - GLASS.x0 - 4), r: 0.9 + r() * 2, d: 5 + r() * 5, delay: -r() * 10, i }))
  const stars = Array.from({ length: 10 }, (_, i) => ({ x: GLASS.x0 + 6 + r() * 100, y: GLASS.y0 + 6 + r() * 70, i }))
  const { x0, y0, x1, y1 } = GLASS
  return (
    <g>
      <g clipPath="url(#xm-glass)">
        <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="url(#xm-night)" />
        {stars.map((st) => <circle key={st.i} cx={st.x} cy={st.y} r={0.9} fill="#fff" className="xmas-twinkle" style={{ animationDelay: `${st.i * 0.37}s` }} />)}
        <circle cx={222} cy={190} r={22} fill="url(#xm-moonGlow)" />
        <circle cx={222} cy={190} r={9.5} fill="#fbf4d6" />
        <circle cx={226} cy={187} r={8.6} fill="#203466" />
        <path d={`M${x0} 318 Q 168 300 196 314 T ${x1} 306 L ${x1} ${y1} L ${x0} ${y1} Z`} fill="#cfdcf0" />
        <path d={`M${x0} 330 Q 175 318 210 328 T ${x1} 322 L ${x1} ${y1} L ${x0} ${y1} Z`} fill="#e9f0fa" />
        {([[150, 318, 16], [168, 312, 22], [232, 306, 19], [246, 310, 14]] as const).map(([x, y, h], i) => (
          <path key={i} d={`M${x} ${y - h} L ${x + h * 0.42} ${y} L ${x - h * 0.42} ${y} Z`} fill="#1b2f4f" />
        ))}
        {flakes.map((f) => (
          <circle key={f.i} cx={f.x} cy={y0 - 6} r={f.r} fill="#fff" opacity={0.92} className="xmas-fall" style={{ animationDuration: `${f.d}s`, animationDelay: `${f.delay}s` }} />
        ))}
        <path d={`M${x0} ${y1 - 5} Q ${x0 + 30} ${y1 - 11} ${x0 + 60} ${y1 - 6} T ${x1} ${y1 - 7} L ${x1} ${y1} L ${x0} ${y1} Z`} fill="#ffffff" />
        <path d={`M${x0} ${y0} L ${x0 + 60} ${y0} L ${x0} ${y0 + 90} Z`} fill="#fff" opacity={0.07} />
        <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="url(#xm-glassShade)" />
      </g>
      {/* Parteluces */}
      <rect x={MULLION_X - 2.6} y={y0} width={5.2} height={y1 - y0} fill="url(#xm-mullionV)" />
      <rect x={x0} y={MULLION_Y - 2.6} width={x1 - x0} height={5.2} fill="url(#xm-mullionH)" />
      <path d={`M${MULLION_X - 5} ${MULLION_Y + 2.6} Q ${MULLION_X} ${MULLION_Y - 1} ${MULLION_X + 7} ${MULLION_Y + 2.6} Z`} fill="#fff" />
    </g>
  )
})

// ---------------------------------------------------------------- foquitos

function Bulb({ x, y, color, delay, size = 1 }: { x: number; y: number; color: string; delay: number; size?: number }) {
  return (
    <g className="xmas-twinkle" style={{ animationDelay: `${delay}s` }}>
      <circle cx={x} cy={y + 1} r={9 * size} fill={color} opacity={0.2} />
      <circle cx={x} cy={y + 1} r={4.8 * size} fill={color} opacity={0.32} />
      <rect x={x - 1.6 * size} y={y - 5.6 * size} width={3.2 * size} height={2.8 * size} rx={0.8} fill="#1d3a26" />
      <ellipse cx={x} cy={y} rx={2.9 * size} ry={4.1 * size} fill={color} />
      <ellipse cx={x - 0.8 * size} cy={y - 1.2 * size} rx={1 * size} ry={1.6 * size} fill="#fff" opacity={0.75} />
    </g>
  )
}

const Lights = memo(function Lights({ style }: { style: LightStyle }) {
  const { colors, star } = lightColors(style)
  return (
    <g>
      <defs>
        <radialGradient id={`xm-star-${style}`}>
          <stop offset="0" stopColor={star} stopOpacity="0.8" />
          <stop offset="0.4" stopColor={star} stopOpacity="0.25" />
          <stop offset="1" stopColor={star} stopOpacity="0" />
        </radialGradient>
      </defs>
      {GARLAND_BULBS.map(([x, y], i) => (
        <Bulb key={`g${i}`} x={x} y={y} color={colors[i % colors.length]!} delay={(i * 0.37) % 2.4} size={0.85} />
      ))}
      {TREE_LIGHTS.map(([x, y], i) => (
        <Bulb key={`t${i}`} x={x} y={y} color={colors[(i * 2 + 1) % colors.length]!} delay={(i * 0.53) % 2.4} size={0.62} />
      ))}
      <g transform={`translate(${STAR[0]} ${STAR[1]})`}>
        <circle r={34} fill={`url(#xm-star-${style})`} className="xmas-glow" style={{ mixBlendMode: 'screen' }} />
      </g>
    </g>
  )
})

// ---------------------------------------------------------------- fuego

const Fire = memo(function Fire() {
  const flames = [
    { x: 476, s: 0.78, d: 0 }, { x: 526, s: 0.82, d: 0.35 }, { x: 500, s: 1.0, d: 0.15 }, { x: 488, s: 0.62, d: 0.55 }, { x: 514, s: 0.66, d: 0.75 }, { x: 458, s: 0.45, d: 0.9 }, { x: 543, s: 0.48, d: 0.25 },
  ]
  return (
    <g>
      <ellipse cx={500} cy={446} rx={92} ry={66} fill="url(#xm-fireGlow)" className="xmas-glow" style={{ mixBlendMode: 'screen' }} />
      <image href="/scene/logs-back.webp" x={400} y={430} width={200} height={70} />
      {flames.map((f, i) => (
        <g key={i} transform={`translate(${f.x} 474) scale(${f.s})`}>
          <path className="xmas-flame" style={{ animationDelay: `${f.d}s` }} d="M0 0 C -36 -4 -38 -60 -8 -118 C -4 -88 14 -82 10 -62 C 26 -74 30 -92 26 -104 C 46 -68 40 -6 0 0 Z" fill="url(#xm-flameOuter)" opacity={0.92} />
          <path className="xmas-flame" style={{ animationDelay: `${f.d + 0.2}s`, animationDuration: '1.1s' }} d="M0 0 C -22 -4 -24 -42 -3 -78 C 1 -58 12 -52 10 -42 C 22 -54 23 -32 21 -25 C 27 -14 17 -2 0 0 Z" fill="url(#xm-flameMid)" />
          <path className="xmas-flame" style={{ animationDelay: `${f.d + 0.4}s`, animationDuration: '0.9s' }} d="M0 0 C -10 -3 -11 -24 0 -42 C 10 -24 10 -3 0 0 Z" fill="url(#xm-flameCore)" />
        </g>
      ))}
      <ellipse cx={500} cy={476} rx={60} ry={9} fill="url(#xm-baseGlow)" className="xmas-glow" style={{ mixBlendMode: 'screen', animationDuration: '1.7s' }} />
      <image href="/scene/logs-front.webp" x={400} y={430} width={200} height={70} />
      {[452, 478, 500, 522, 546, 466, 534].map((x, i) => (
        <circle key={`e${x}`} cx={x} cy={452} r={1.3 + (i % 2) * 0.8} fill="#ffcf6b" className="xmas-ember"
          style={{ animationDelay: `${i * 0.47}s`, animationDuration: `${2.4 + (i % 3) * 0.6}s`, ['--dx' as string]: `${(i % 2 ? 1 : -1) * (4 + i * 2)}px` }} />
      ))}
    </g>
  )
})

// ---------------------------------------------------------------- calcetines

const STOCKING_X = [376, 438, 500, 562, 624]
// La primera carta va al calcetín del centro, luego a los lados.
const FILL_ORDER = [2, 1, 3, 0, 4]
const STOCKING_BODY = 'M-20 26 L 20 26 L 20 92 C 20 102 28 108 40 110 C 54 112 58 128 46 136 C 36 142 14 140 -4 132 C -18 126 -22 114 -20 100 Z'

function StockingPattern({ variant, color }: { variant: number; color: string }) {
  const light = color === '#efe8da' ? '#c42a3a' : '#f8f1e4'
  if (variant === 1 || variant === 4) {
    return (
      <g fill={light}>
        {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={-30} y={30 + k * (variant === 4 ? 18 : 14)} width={80} height={variant === 4 ? 7 : 5} opacity={0.95} />)}
        <rect x={-30} y={34} width={80} height={2} fill="#e5ad2b" opacity={0.7} />
      </g>
    )
  }
  if (variant === 2) {
    return (
      <g stroke={light} strokeWidth={2} strokeLinecap="round">
        {([[0, 48], [16, 70], [-2, 92], [22, 104]] as const).map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <line x1={-6} y1={0} x2={6} y2={0} /><line x1={0} y1={-6} x2={0} y2={6} /><line x1={-4.5} y1={-4.5} x2={4.5} y2={4.5} /><line x1={-4.5} y1={4.5} x2={4.5} y2={-4.5} />
          </g>
        ))}
        <path d="M-24 36 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5" fill="none" strokeWidth={1.6} />
      </g>
    )
  }
  return (
    <g fill={light}>
      {[36, 52, 68, 84, 100].map((y, r) => [-14, 0, 14].map((x) => <circle key={`${r}-${x}`} cx={x + (r % 2 ? 7 : 0)} cy={y} r={3.4} />))}
      {[44, 76].map((y) => <rect key={y} x={-26} y={y - 1} width={60} height={2} fill="#e5ad2b" opacity={0.8} />)}
    </g>
  )
}

function Stocking({ x, i, color, letter, hasLetter, name, onClick, sway }: {
  x: number; i: number; color: string; letter?: EnvelopeDesign; hasLetter: boolean; name?: string; onClick?: () => void; sway: boolean
}) {
  const y = 262
  const envColor = letter ? colorHex(letter.color) : '#f3ebdd'
  const contrast = color === '#efe8da' ? '#c42a3a' : '#f8f1e4'
  return (
    <g
      transform={`translate(${x} ${y})`}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : undefined }}
      role={onClick ? 'button' : undefined}
      aria-label={onClick ? (hasLetter ? 'Calcetín con carta' : 'Calcetín vacío') : undefined}
    >
      <g transform="scale(0.86)">
        <g className={sway ? 'xmas-sway' : undefined} style={{ animationDelay: `${i * -0.8}s` }}>
          <image href="/scene/stocking-shadow.webp" x={-29} y={6} width={110} height={165} />
          <path d="M-4 -2 Q 0 -8 4 -2" fill="none" stroke="#b88a35" strokeWidth={2.4} />
          <line x1={0} y1={-2} x2={0} y2={12} stroke="#c9a24a" strokeWidth={2} />
          {hasLetter && (
            <g transform="translate(4 -6) rotate(-10)" className="xmas-peek">
              <rect x={-20} y={-12} width={44} height={32} rx={2.5} fill={envColor} stroke={shade(envColor, -0.28)} strokeWidth={1.2} />
              <rect x={-20} y={-12} width={44} height={32} rx={2.5} fill="url(#xm-envShade)" />
              <path d="M-20 -12 L 2 6 L 24 -12" fill="none" stroke={shade(envColor, -0.32)} strokeWidth={1.2} />
              <circle cx={2} cy={6} r={4.6} fill="#b81f2a" />
              <circle cx={1} cy={5} r={1.4} fill="#fff" opacity={0.4} />
            </g>
          )}
          <path d={STOCKING_BODY} fill={color} />
          <clipPath id={`xm-st-${i}`}><path d={STOCKING_BODY} /></clipPath>
          <g clipPath={`url(#xm-st-${i})`}>
            <StockingPattern variant={i} color={color} />
            <path d="M-22 112 C -14 128 10 138 50 134 L 60 150 L -30 150 Z" fill={contrast} opacity={0.9} />
            <path d="M18 92 C 22 104 34 106 44 110 L 60 104 L 60 90 Z" fill={contrast} opacity={0.9} />
            <rect x={-30} y={20} width={100} height={130} fill="url(#xm-knit)" />
            <rect x={-30} y={20} width={100} height={130} fill="url(#xm-stockShade)" />
            <rect x={-30} y={20} width={100} height={130} fill="url(#xm-stockFire)" />
          </g>
          <image href="/scene/cuff.webp" x={-28} y={4} width={56} height={34} />
          {name && (
            <g transform="translate(12 30) rotate(8)">
              <line x1={-6} y1={-6} x2={0} y2={0} stroke="#8a6a3f" strokeWidth={1} />
              <path d="M-2 0 L 34 0 L 40 8 L 34 16 L -2 16 Z" fill="#d8b98a" stroke="#a9834f" strokeWidth={0.8} />
              <circle cx={3} cy={8} r={1.6} fill="#8a6a3f" />
              <text x={20} y={12} textAnchor="middle" fontFamily="Caveat, cursive" fontSize={12} fontWeight={600} fill="#4a3320">{name.length > 7 ? `${name.slice(0, 6)}…` : name}</text>
            </g>
          )}
        </g>
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- mesa (leche y galletas)

const TableTreats = memo(function TableTreats() {
  return (
    <g>
      <ellipse cx={473} cy={524} rx={30} ry={7.5} fill="#000" opacity={0.25} />
      <ellipse cx={471} cy={521} rx={28} ry={7} fill="#f2efe8" />
      <ellipse cx={471} cy={520.5} rx={21} ry={5} fill="#e6e1d6" />
      {([[462, 518], [474, 520], [484, 517], [469, 514]] as const).map(([x, y], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={8} ry={3.6} fill="#a8692e" />
          <ellipse cx={x} cy={y - 0.8} rx={7.4} ry={3} fill="#cc8a45" />
          <circle cx={x - 2} cy={y - 1} r={0.9} fill="#3a2214" /><circle cx={x + 2.5} cy={y - 0.2} r={0.8} fill="#3a2214" />
        </g>
      ))}
      <ellipse cx={540} cy={521} rx={10} ry={3} fill="#000" opacity={0.25} />
      <path d="M531 489 L 549 489 L 547.5 520 Q 540 523 532.5 520 Z" fill="url(#xm-glassCyl)" />
      <path d="M532 498 L 548 498 L 547.5 520 Q 540 523 532.5 520 Z" fill="#fbfbf8" />
      <ellipse cx={540} cy={498} rx={8} ry={2} fill="#ffffff" />
      <ellipse cx={540} cy={489} rx={9} ry={2.2} fill="none" stroke="#e8edf0" strokeWidth={0.8} />
      <rect x={534} y={492} width={2.2} height={26} rx={1} fill="#fff" opacity={0.8} />
      <g transform="translate(497 527) rotate(-4)">
        <path d="M0 -14 L 44 -14 L 46 0 L -2 0 Z" fill="#efe6d4" />
        <path d="M-2 0 L 46 0 L 44 6 L 0 6 Z" fill="#d7cbb2" />
        <text x={22} y={-4.5} textAnchor="middle" fontFamily="Caveat, cursive" fontSize={10.5} fontWeight={600} fill="#3b2a1d">Para Santa</text>
      </g>
    </g>
  )
})

// ---------------------------------------------------------------- escena

export interface FireplaceSceneProps {
  stockingColor: StockingColor
  /** Color de la pared, de la alfombra y de los foquitos. */
  wall?: WallColor
  rug?: RugColor
  lights?: LightStyle
  /** Nombre en la etiqueta del calcetín central. */
  ownerName?: string
  year: number
  /** Diseños de los sobres que asoman de los calcetines (los primeros 5). */
  letters?: EnvelopeDesign[]
  /** Oculta la leche y las galletas (para poner un sobre encima de la mesa). */
  clearTable?: boolean
  night?: boolean
  onStockingClick?: (index: number) => void
  className?: string
  children?: ReactNode
}

export function FireplaceScene({
  stockingColor, wall = DEFAULT_DECOR.wall, rug = DEFAULT_DECOR.rug, lights = DEFAULT_DECOR.lights,
  ownerName, year, letters = [], clearTable = false, night = false, onStockingClick, className, children,
}: FireplaceSceneProps) {
  const color = stockingHex(stockingColor)
  const inStockings = useMemo(() => {
    const slots: (EnvelopeDesign | undefined)[] = [undefined, undefined, undefined, undefined, undefined]
    letters.slice(0, 5).forEach((l, k) => { slots[FILL_ORDER[k]!] = l })
    return slots
  }, [letters])
  const extra = Math.max(0, letters.length - 5)

  return (
    <div className={cn('relative w-full select-none', className)} style={{ aspectRatio: `${W} / ${H}` }}>
      <RoomCanvas wall={wall} rug={rug} night={night} />
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" role="img" aria-label="Sala navideña con chimenea encendida">
        <defs>
          <clipPath id="xm-glass"><rect x={GLASS.x0} y={GLASS.y0} width={GLASS.x1 - GLASS.x0} height={GLASS.y1 - GLASS.y0} /></clipPath>
          <linearGradient id="xm-night" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0f1a3a" />
            <stop offset="0.7" stopColor="#2e4777" />
            <stop offset="1" stopColor="#4c6698" />
          </linearGradient>
          <radialGradient id="xm-moonGlow">
            <stop offset="0" stopColor="#fdf3c8" stopOpacity="0.5" />
            <stop offset="1" stopColor="#fdf3c8" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="xm-glassShade" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0.35" />
            <stop offset="0.12" stopColor="#000" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="xm-mullionV" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#d9d4ca" /><stop offset="0.4" stopColor="#fbf8f1" /><stop offset="1" stopColor="#cfc9bd" />
          </linearGradient>
          <linearGradient id="xm-mullionH" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fbf8f1" /><stop offset="1" stopColor="#c9c2b5" />
          </linearGradient>
          <radialGradient id="xm-starGlow">
            <stop offset="0" stopColor="#ffe9a0" stopOpacity="0.75" />
            <stop offset="0.4" stopColor="#ffd25a" stopOpacity="0.25" />
            <stop offset="1" stopColor="#ffd25a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="xm-fireGlow" cx="0.5" cy="0.7" r="0.6">
            <stop offset="0" stopColor="#ffb347" stopOpacity="0.85" />
            <stop offset="0.5" stopColor="#ff7a1a" stopOpacity="0.3" />
            <stop offset="1" stopColor="#ff7a1a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="xm-baseGlow">
            <stop offset="0" stopColor="#fff2b0" stopOpacity="0.95" />
            <stop offset="0.6" stopColor="#ffb040" stopOpacity="0.5" />
            <stop offset="1" stopColor="#ff8020" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="xm-flameOuter" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ff4d0d" />
            <stop offset="0.45" stopColor="#ff7f17" />
            <stop offset="0.85" stopColor="#ffa526" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ffb83a" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="xm-flameMid" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ffae2b" />
            <stop offset="0.8" stopColor="#ffd96a" />
            <stop offset="1" stopColor="#ffe99a" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="xm-flameCore" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#fffbe0" />
            <stop offset="1" stopColor="#fff0a8" stopOpacity="0.6" />
          </linearGradient>
          <radialGradient id="xm-roomGlow" cx="0.5" cy="0.62" r="0.55">
            <stop offset="0" stopColor="#ff9a3c" stopOpacity="0.26" />
            <stop offset="1" stopColor="#ff9a3c" stopOpacity="0" />
          </radialGradient>
          <pattern id="xm-knit" width="8" height="8" patternUnits="userSpaceOnUse">
            <image href="/scene/knit.png" width="8" height="8" />
          </pattern>
          <linearGradient id="xm-stockShade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#000" stopOpacity="0.32" />
            <stop offset="0.22" stopColor="#fff" stopOpacity="0.1" />
            <stop offset="0.45" stopColor="#000" stopOpacity="0" />
            <stop offset="0.8" stopColor="#000" stopOpacity="0.28" />
            <stop offset="1" stopColor="#000" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="xm-stockFire" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0.18" />
            <stop offset="0.35" stopColor="#000" stopOpacity="0" />
            <stop offset="0.75" stopColor="#ff8a3d" stopOpacity="0" />
            <stop offset="1" stopColor="#ff8a3d" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="xm-envShade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="1" stopColor="#000" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="xm-glassCyl" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#c9d6dc" stopOpacity="0.7" />
            <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.5" />
            <stop offset="1" stopColor="#aebcc4" stopOpacity="0.7" />
          </linearGradient>
        </defs>

        {/* La sala horneada (pared, piso, chimenea, árbol, mesa…) está en el canvas de abajo. */}

        <WindowView />
        <text x={500} y={197} textAnchor="middle" fontFamily="'Fraunces Variable', Georgia, serif" fontStyle="italic" fontWeight={700} fontSize={23} fill="#2a1d14">{year}</text>

        <Fire />

        {/* Luz cálida del fuego que respira sobre toda la sala */}
        <ellipse cx={500} cy={470} rx={430} ry={300} fill="url(#xm-roomGlow)" className="xmas-glow" style={{ mixBlendMode: 'screen' }} />
        {night && <ellipse cx={500} cy={500} rx={330} ry={230} fill="url(#xm-roomGlow)" opacity={0.9} className="xmas-glow" style={{ mixBlendMode: 'screen', animationDelay: '-0.7s' }} />}

        {STOCKING_X.map((x, i) => (
          <Stocking key={x} x={x} i={i} color={color} letter={inStockings[i]} hasLetter={Boolean(inStockings[i])} name={i === 2 ? ownerName : undefined}
            onClick={onStockingClick ? () => onStockingClick(i) : undefined} sway />
        ))}
        <Lights style={lights} />

        {!clearTable && <TableTreats />}
        {extra > 0 && (
          <g transform="translate(588 522)">
            <rect x={-14} y={-10} width={32} height={22} rx={2} fill="#f3ebdd" stroke="#c9b9a0" transform="rotate(8)" />
            <rect x={-18} y={-12} width={32} height={22} rx={2} fill="#f5d2d0" stroke="#c9a5a2" transform="rotate(-6)" />
            <circle cx={18} cy={-14} r={10} fill="#c42a3a" />
            <text x={18} y={-10.5} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#fff" fontFamily="'Inter Variable', sans-serif">+{extra}</text>
          </g>
        )}
      </svg>
      {children}
    </div>
  )
}

/** Nieve que cae sobre el fondo de la página (capa HTML, no bloquea toques). */
export const SnowLayer = memo(function SnowLayer({ count = 36, className }: { count?: number; className?: string }) {
  const flakes = useMemo(() => {
    const r = rng(99)
    return Array.from({ length: count }, (_, i) => ({
      i, left: r() * 100, size: 2 + r() * 4, dur: 9 + r() * 10, delay: -r() * 18, drift: (r() - 0.5) * 60, op: 0.35 + r() * 0.5,
    }))
  }, [count])
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      {flakes.map((f) => (
        <span
          key={f.i}
          className="xmas-snowflake absolute -top-4 rounded-full bg-white"
          style={{
            left: `${f.left}%`, width: f.size, height: f.size, opacity: f.op,
            animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ['--drift' as string]: `${f.drift}px`,
          }}
        />
      ))}
    </div>
  )
})
