import { memo, useMemo, type ReactNode } from 'react'
import { cn } from '@/utils/cn'
import { colorHex, shade, stockingHex, type EnvelopeDesign, type StockingColor } from '../options'

/**
 * Sala navideña ilustrada en SVG (sin imágenes): pared con lambrín, ventana nevada, chimenea de ladrillo
 * con fuego animado, guirnalda con foquitos, calcetines, nochebuenas, árbol y mesa de centro sobre un
 * piso redondo tipo diorama. Todo se dibuja en un lienzo de 1000×760; los hijos (`children`) se
 * posicionan encima en porcentajes de ese mismo lienzo.
 */

const W = 1000
const H = 760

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

const LIGHT_COLORS = ['#ff4d4d', '#ffd23f', '#4cd37a', '#4da3ff', '#ff9a3c', '#ff6fb5']
const NEEDLES = ['#245a33', '#2f6d3d', '#3b8048', '#1d4a2b', '#4a9156']

// ---------------------------------------------------------------- partes estáticas (memoizadas)

const Bricks = memo(function Bricks() {
  const r = rng(7)
  const rows: ReactNode[] = []
  const top = 262
  const rowH = 21
  for (let row = 0; row * rowH + top < 500; row++) {
    const y = top + row * rowH
    const offset = row % 2 ? -26 : 0
    for (let x = 330 + offset; x < 670; x += 52) {
      const tone = ['#a3412d', '#9a3a28', '#ad4a33', '#93372a', '#b5533a', '#8c3324'][Math.floor(r() * 6)]
      rows.push(<rect key={`${row}-${x}`} x={x + 1.5} y={y + 1.5} width={49} height={rowH - 3} rx={2} fill={tone} />)
    }
  }
  return (
    <g clipPath="url(#xm-body)">
      <rect x={330} y={262} width={340} height={240} fill="#d9c6b0" />
      {rows}
      <rect x={330} y={262} width={340} height={240} fill="url(#xm-brickShade)" />
    </g>
  )
})

const Garland = memo(function Garland() {
  const r = rng(11)
  const strokes: ReactNode[] = []
  // Tramo superior sobre la repisa
  for (let x = 296; x <= 704; x += 3.2) {
    for (let k = 0; k < 3; k++) {
      const a = (r() - 0.5) * Math.PI
      const len = 9 + r() * 9
      const cx = x
      const cy = 236 + (r() - 0.5) * 12
      strokes.push(
        <line key={`t${x}-${k}`} x1={cx} y1={cy} x2={cx + Math.cos(a) * len} y2={cy - Math.abs(Math.sin(a)) * len * 0.9 + (r() - 0.3) * 8}
          stroke={NEEDLES[Math.floor(r() * NEEDLES.length)]} strokeWidth={2.2} strokeLinecap="round" />,
      )
    }
  }
  // Caídas a los lados de la chimenea
  for (const side of [-1, 1] as const) {
    for (let t = 0; t <= 1; t += 0.03) {
      const x = 500 + side * (205 + Math.sin(t * Math.PI) * 14 + t * 6)
      const y = 238 + t * 150
      for (let k = 0; k < 3; k++) {
        const a = r() * Math.PI * 2
        const len = 8 + r() * 8
        strokes.push(
          <line key={`s${side}${t.toFixed(2)}-${k}`} x1={x} y1={y} x2={x + Math.cos(a) * len} y2={y + Math.sin(a) * len}
            stroke={NEEDLES[Math.floor(r() * NEEDLES.length)]} strokeWidth={2.2} strokeLinecap="round" />,
        )
      }
    }
  }
  return (
    <g>
      <path d="M296 236 Q 400 244 500 235 T 704 236" stroke="#1f4d2b" strokeWidth={15} strokeLinecap="round" fill="none" />
      <path d="M298 240 C 284 300 300 340 291 388 M702 240 C 716 300 700 340 709 388" stroke="#1f4d2b" strokeWidth={11} strokeLinecap="round" fill="none" />
      {strokes}
    </g>
  )
})

const Lights = memo(function Lights() {
  const bulbs: { x: number; y: number }[] = []
  for (let i = 0; i <= 22; i++) {
    const x = 304 + i * (392 / 22)
    bulbs.push({ x, y: 230 + Math.sin(i * 1.3) * 3 })
  }
  return (
    <g>
      <path d="M300 232 Q 400 240 500 231 T 700 232" fill="none" stroke="#1d3a24" strokeWidth={1.2} opacity={0.7} />
      {bulbs.map((b, i) => {
        const c = LIGHT_COLORS[i % LIGHT_COLORS.length]
        return (
          <g key={i} className="xmas-twinkle" style={{ animationDelay: `${(i * 0.37) % 2.4}s` }}>
            <circle cx={b.x} cy={b.y} r={9} fill={c} opacity={0.28} filter="url(#xm-blur)" />
            <rect x={b.x - 1.8} y={b.y - 7} width={3.6} height={3} rx={1} fill="#444" />
            <ellipse cx={b.x} cy={b.y} rx={3.4} ry={4.8} fill={c} />
            <ellipse cx={b.x - 1} cy={b.y - 1.5} rx={1} ry={1.6} fill="#fff" opacity={0.7} />
          </g>
        )
      })}
    </g>
  )
})

const Wreath = memo(function Wreath() {
  const r = rng(23)
  const needles: ReactNode[] = []
  for (let i = 0; i < 260; i++) {
    const a = r() * Math.PI * 2
    const rad = 42 + (r() - 0.5) * 22
    const x = 500 + Math.cos(a) * rad
    const y = 102 + Math.sin(a) * rad
    const d = a + Math.PI / 2 + (r() - 0.5) * 1.2
    const len = 8 + r() * 7
    needles.push(<line key={i} x1={x} y1={y} x2={x + Math.cos(d) * len} y2={y + Math.sin(d) * len} stroke={NEEDLES[Math.floor(r() * 5)]} strokeWidth={2.4} strokeLinecap="round" />)
  }
  const berries = [0.3, 1.1, 1.9, 2.6, 3.5, 4.2, 5.0, 5.7].map((a, i) => (
    <g key={i}>
      <circle cx={500 + Math.cos(a) * 46} cy={102 + Math.sin(a) * 46} r={4.2} fill="#c3202d" />
      <circle cx={500 + Math.cos(a) * 46 + 5} cy={102 + Math.sin(a) * 46 + 2} r={3.4} fill="#a5141f" />
      <circle cx={500 + Math.cos(a) * 46 - 1.2} cy={102 + Math.sin(a) * 46 - 1.4} r={1.1} fill="#fff" opacity={0.7} />
    </g>
  ))
  const cones = [0.75, 2.25, 3.9, 5.35].map((a, i) => (
    <ellipse key={i} cx={500 + Math.cos(a) * 38} cy={102 + Math.sin(a) * 38} rx={5} ry={7.5} fill="#7a4a2a" stroke="#5a3218" strokeWidth={1}
      transform={`rotate(${(a * 180) / Math.PI} ${500 + Math.cos(a) * 38} ${102 + Math.sin(a) * 38})`} />
  ))
  return (
    <g>
      <circle cx={503} cy={108} r={44} fill="none" stroke="#000" strokeOpacity={0.14} strokeWidth={26} filter="url(#xm-blur)" />
      <circle cx={500} cy={102} r={43} fill="none" stroke="#1f4d2b" strokeWidth={22} />
      {needles}
      {cones}
      {berries}
      {/* Moño */}
      <g transform="translate(500 146)">
        <path d="M0 0 C -14 -16 -34 -12 -30 2 C -27 12 -10 8 0 0 Z" fill="#c8202e" />
        <path d="M0 0 C 14 -16 34 -12 30 2 C 27 12 10 8 0 0 Z" fill="#c8202e" />
        <path d="M-2 2 L -16 34 L -8 31 L -3 38 L 2 4 Z" fill="#a8131f" />
        <path d="M2 2 L 16 34 L 8 31 L 3 38 L -2 4 Z" fill="#a8131f" />
        <ellipse cx={0} cy={1} rx={6} ry={5.5} fill="#dc3140" />
        <path d="M-24 -2 C -18 -8 -10 -6 -4 -1" stroke="#ff8a90" strokeWidth={1.4} fill="none" opacity={0.6} />
      </g>
    </g>
  )
})

function Poinsettia({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  const bracts = Array.from({ length: 9 }, (_, i) => (i / 9) * 360)
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <ellipse cx={0} cy={58} rx={40} ry={8} fill="#000" opacity={0.18} />
      <path d="M-30 6 L 30 6 L 24 56 L -24 56 Z" fill="#c2672f" />
      <path d="M-30 6 L 30 6 L 29 14 L -29 14 Z" fill="#a8542a" />
      <rect x={-33} y={0} width={66} height={10} rx={3} fill="#d27a3b" />
      <path d="M-26 30 L 26 30 L 25 36 L -25 36 Z" fill="#6f8a3a" opacity={0.75} />
      {[-50, -20, 15, 45].map((a, i) => (
        <ellipse key={i} cx={Math.sin((a * Math.PI) / 180) * 22} cy={-8 - Math.cos((a * Math.PI) / 180) * 10} rx={9} ry={22} fill={i % 2 ? '#2e6b37' : '#3c7f44'}
          transform={`rotate(${a} ${Math.sin((a * Math.PI) / 180) * 22} ${-8 - Math.cos((a * Math.PI) / 180) * 10})`} />
      ))}
      <g transform="translate(0 -22)">
        {bracts.map((a, i) => (
          <path key={i} d="M0 0 C 7 -10 6 -26 0 -38 C -6 -26 -7 -10 0 0 Z" fill={i % 2 ? '#d0202d' : '#e53441'} transform={`rotate(${a + (i % 2) * 18})`} />
        ))}
        {bracts.map((a, i) => (
          <path key={`in${i}`} d="M0 0 C 4 -7 4 -16 0 -23 C -4 -16 -4 -7 0 0 Z" fill="#f04a55" transform={`rotate(${a + 20})`} />
        ))}
        {[[0, 0], [4, 2], [-3, 3], [2, -4], [-4, -2]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={2.2} fill="#f1c93b" stroke="#7a8a2a" strokeWidth={0.6} />)}
      </g>
    </g>
  )
}

const Tree = memo(function Tree() {
  const tiers = [
    { y: 205, w: 52, h: 70 },
    { y: 250, w: 78, h: 80 },
    { y: 300, w: 104, h: 90 },
    { y: 355, w: 130, h: 100 },
  ]
  const cx = 842
  const ornaments: [number, number, string][] = [
    [828, 262, '#d8303c'], [858, 290, '#f2c94c'], [818, 320, '#3f7bd8'], [868, 340, '#d8303c'], [842, 312, '#ffffff'],
    [800, 380, '#f2c94c'], [886, 392, '#3f7bd8'], [842, 372, '#d8303c'], [812, 420, '#ffffff'], [870, 430, '#f2c94c'],
  ]
  const lights = Array.from({ length: 22 }, (_, i) => {
    const t = i / 21
    const y = 220 + t * 220
    const spread = 18 + t * 52
    return { x: cx + Math.sin(i * 1.9) * spread, y, c: LIGHT_COLORS[(i * 2) % LIGHT_COLORS.length] }
  })
  return (
    <g>
      <ellipse cx={cx} cy={505} rx={90} ry={14} fill="#000" opacity={0.18} />
      <rect x={cx - 9} y={450} width={18} height={30} fill="#6d4426" />
      {tiers.map((t, i) => {
        const teeth = 6 + i
        let d = `M${cx} ${t.y - t.h * 0.35} `
        for (let k = 0; k <= teeth; k++) {
          const x = cx - t.w + (2 * t.w * k) / teeth
          d += `L${x} ${t.y + t.h * 0.65} `
          if (k < teeth) d += `L${x + t.w / teeth} ${t.y + t.h * 0.55} `
        }
        d += 'Z'
        return (
          <g key={i}>
            <path d={d} fill={i % 2 ? '#2b6a3a' : '#2f7340'} />
            <path d={`M${cx} ${t.y - t.h * 0.35} L ${cx + t.w} ${t.y + t.h * 0.65} L ${cx} ${t.y + t.h * 0.6} Z`} fill="#1f4f2c" opacity={0.35} />
          </g>
        )
      })}
      <path d="M790 288 Q 842 318 892 300 M 776 352 Q 842 384 904 360 M 760 418 Q 842 450 918 424" stroke="#f3e2b3" strokeWidth={1.6} fill="none" opacity={0.55} strokeDasharray="2 5" />
      {ornaments.map(([x, y, c], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={7} fill={c} />
          <circle cx={x - 2.2} cy={y - 2.4} r={2} fill="#fff" opacity={0.65} />
        </g>
      ))}
      {lights.map((l, i) => (
        <g key={`l${i}`} className="xmas-twinkle" style={{ animationDelay: `${(i * 0.53) % 2.4}s` }}>
          <circle cx={l.x} cy={l.y} r={7} fill={l.c} opacity={0.35} filter="url(#xm-blur)" />
          <circle cx={l.x} cy={l.y} r={2.6} fill={l.c} />
        </g>
      ))}
      {/* Estrella */}
      <g transform={`translate(${cx} 178)`}>
        <circle r={22} fill="#ffe27a" opacity={0.45} filter="url(#xm-blur)" className="xmas-glow" />
        <g className="xmas-spin">
          <path d="M0 -17 L 5 -5 L 17 -5 L 7 3 L 11 16 L 0 8 L -11 16 L -7 3 L -17 -5 L -5 -5 Z" fill="#f6c83e" stroke="#d79b1c" strokeWidth={1.2} />
        </g>
      </g>
      {/* Regalos */}
      <g>
        <rect x={772} y={462} width={44} height={40} rx={3} fill="#3c6fc9" />
        <rect x={790} y={462} width={8} height={40} fill="#f2c94c" />
        <rect x={772} y={476} width={44} height={7} fill="#f2c94c" />
        <path d="M794 462 c -12 -14 -20 -4 -10 0 Z M794 462 c 12 -14 20 -4 10 0 Z" fill="#f2c94c" />
        <rect x={868} y={448} width={52} height={54} rx={3} fill="#cf2f3c" />
        <rect x={889} y={448} width={9} height={54} fill="#f6efe2" />
        <rect x={868} y={468} width={52} height={8} fill="#f6efe2" />
        <path d="M893 448 c -14 -16 -24 -4 -12 0 Z M893 448 c 14 -16 24 -4 12 0 Z" fill="#f6efe2" />
        <rect x={820} y={476} width={40} height={26} rx={3} fill="#2c8a78" />
        <rect x={836} y={476} width={7} height={26} fill="#e2612f" />
      </g>
    </g>
  )
})

function WindowSnow() {
  const r = rng(5)
  const flakes = Array.from({ length: 26 }, (_, i) => ({ x: 132 + r() * 118, r: 1 + r() * 2.2, d: 4 + r() * 5, delay: -r() * 9, i }))
  return (
    <g>
      <rect x={124} y={146} width={132} height={232} rx={6} fill="#f7f1e6" />
      <rect x={120} y={372} width={140} height={12} rx={3} fill="#efe6d6" />
      <rect x={120} y={382} width={140} height={4} fill="#000" opacity={0.08} />
      <g clipPath="url(#xm-glass)">
        <rect x={134} y={156} width={112} height={212} fill="url(#xm-night)" />
        <circle cx={210} cy={192} r={13} fill="#fdf6da" />
        <circle cx={216} cy={187} r={12} fill="#2a3b66" opacity={0.9} />
        {[[150, 175], [236, 230], [170, 216], [200, 160], [228, 300]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={1.1} fill="#fff" className="xmas-twinkle" style={{ animationDelay: `${i * 0.6}s` }} />
        ))}
        {/* Pinos a lo lejos y nieve acumulada */}
        <path d="M134 330 L 150 300 L 166 330 Z M 160 336 L 180 296 L 200 336 Z M 205 334 L 222 306 L 239 334 Z" fill="#1d3550" />
        <path d="M134 340 Q 170 322 205 338 T 246 332 L 246 368 L 134 368 Z" fill="#e8eef7" />
        {flakes.map((f) => (
          <circle key={f.i} cx={f.x} cy={150} r={f.r} fill="#fff" opacity={0.9} className="xmas-fall" style={{ animationDuration: `${f.d}s`, animationDelay: `${f.delay}s` }} />
        ))}
      </g>
      <rect x={187} y={156} width={6} height={212} fill="#f7f1e6" />
      <rect x={134} y={258} width={112} height={6} fill="#f7f1e6" />
      <path d="M134 368 Q 150 360 170 366 Q 200 358 246 366 L 246 370 L 134 370 Z" fill="#fff" />
      <path d="M122 371 Q 150 362 190 369 Q 230 362 258 370 L 258 374 L 122 374 Z" fill="#fff" />
    </g>
  )
}

// Piso del diorama: borde trasero recto (donde se apoya la pared) y frente redondeado.
const FLOOR = 'M64 496 L 936 496 Q 992 500 994 570 Q 992 716 500 726 Q 8 716 6 570 Q 8 500 64 496 Z'

const Floor = memo(function Floor() {
  const r = rng(3)
  const lines = [508, 520, 534, 550, 568, 589, 613, 640, 670, 703]
  const joints: ReactNode[] = []
  lines.forEach((y, i) => {
    const next = lines[i + 1] ?? 740
    for (let k = 0; k < 7; k++) {
      const x = 0 + r() * 1000
      joints.push(<line key={`${i}-${k}`} x1={x} y1={y} x2={x + (x - 500) * 0.04} y2={next} stroke="#5f3418" strokeOpacity={0.35} strokeWidth={1.2} />)
    }
  })
  return (
    <g>
      <path d={FLOOR} fill="#5e3317" transform="translate(0 22)" />
      <path d={FLOOR} fill="url(#xm-wood)" />
      <g clipPath="url(#xm-floorClip)">
        {lines.map((y) => <line key={y} x1={-50} y1={y} x2={1050} y2={y} stroke="#5f3418" strokeOpacity={0.4} strokeWidth={1.4} />)}
        {joints}
        <path d={FLOOR} fill="url(#xm-floorShade)" />
      </g>
      {/* Huellas de nieve rumbo a la chimenea */}
      <g fill="#f8f4ec" opacity={0.42}>
        {([[96, 664, -16], [132, 646, -20], [164, 668, -16], [198, 648, -20], [904, 664, 16], [868, 646, 20], [836, 668, 16], [802, 648, 20]] as const).map(([x, y, a], i) => (
          <g key={i} transform={`rotate(${a} ${x} ${y})`}>
            <ellipse cx={x + 3} cy={y} rx={8.5} ry={4.6} />
            <ellipse cx={x - 9} cy={y} rx={3.6} ry={3.8} />
          </g>
        ))}
      </g>
    </g>
  )
})

const Rug = memo(function Rug() {
  return (
    <g>
      <path d="M312 556 L 688 556 L 786 702 L 214 702 Z" fill="#1f4a2f" />
      <path d="M326 564 L 674 564 L 762 694 L 238 694 Z" fill="url(#xm-plaid)" />
      <path d="M326 564 L 674 564 L 762 694 L 238 694 Z" fill="none" stroke="#e9d9a8" strokeWidth={2} strokeDasharray="3 9" opacity={0.8} />
      {Array.from({ length: 30 }, (_, i) => <line key={i} x1={216 + i * 19.3} y1={702} x2={214 + i * 19.3} y2={710} stroke="#e7dcc4" strokeWidth={2} />)}
    </g>
  )
})

// ---------------------------------------------------------------- calcetines

const STOCKING_X = [376, 438, 500, 562, 624]
// La primera carta va al calcetín del centro, luego a los lados.
const FILL_ORDER = [2, 1, 3, 0, 4]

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
  const body = 'M-20 26 L 20 26 L 20 92 C 20 102 28 108 40 110 C 54 112 58 128 46 136 C 36 142 14 140 -4 132 C -18 126 -22 114 -20 100 Z'
  const envColor = letter ? colorHex(letter.color) : '#f3ebdd'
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
        <circle cx={0} cy={0} r={4} fill="none" stroke="#c89b3c" strokeWidth={2.4} />
        <line x1={0} y1={4} x2={0} y2={12} stroke="#c89b3c" strokeWidth={2} />
        {hasLetter && (
          <g transform="translate(4 -6) rotate(-10)" className="xmas-peek">
            <rect x={-20} y={-12} width={44} height={32} rx={2.5} fill={envColor} stroke={shade(envColor, -0.28)} strokeWidth={1.2} />
            <path d={`M-20 -12 L 2 6 L 24 -12`} fill="none" stroke={shade(envColor, -0.32)} strokeWidth={1.2} />
            <circle cx={2} cy={6} r={4.6} fill="#b81f2a" />
            <circle cx={1} cy={5} r={1.4} fill="#fff" opacity={0.4} />
          </g>
        )}
        <path d={body} fill={color} />
        <clipPath id={`xm-st-${i}`}><path d={body} /></clipPath>
        <g clipPath={`url(#xm-st-${i})`}>
          <StockingPattern variant={i} color={color} />
          <rect x={-30} y={20} width={100} height={130} fill="url(#xm-knit)" />
          <path d="M-22 112 C -14 128 10 138 50 134 L 60 150 L -30 150 Z" fill={color === '#efe8da' ? '#c42a3a' : '#f8f1e4'} opacity={0.9} />
          <path d="M18 92 C 22 104 34 106 44 110 L 60 104 L 60 90 Z" fill={color === '#efe8da' ? '#c42a3a' : '#f8f1e4'} opacity={0.9} />
          <rect x={-30} y={20} width={100} height={130} fill="url(#xm-stockShade)" />
        </g>
        {/* Puño esponjoso */}
        <rect x={-25} y={8} width={50} height={22} rx={9} fill="#fbf7ef" />
        {[-20, -10, 0, 10, 20].map((cx) => <circle key={cx} cx={cx} cy={29} r={5} fill="#fbf7ef" />)}
        <rect x={-25} y={8} width={50} height={8} rx={4} fill="#fff" opacity={0.8} />
        <rect x={-25} y={22} width={50} height={8} fill="#e6dccb" opacity={0.45} />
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

// ---------------------------------------------------------------- escena

export interface FireplaceSceneProps {
  stockingColor: StockingColor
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
  stockingColor, ownerName, year, letters = [], clearTable = false, night = false, onStockingClick, className, children,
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
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" role="img" aria-label="Sala navideña con chimenea encendida">
        <defs>
          <filter id="xm-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" /></filter>
          <filter id="xm-blurBig" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18" /></filter>
          <linearGradient id="xm-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6efe3" />
            <stop offset="1" stopColor="#eadcc6" />
          </linearGradient>
          <pattern id="xm-bead" width="30" height="40" patternUnits="userSpaceOnUse">
            <line x1="0.5" y1="0" x2="0.5" y2="40" stroke="#b89c78" strokeOpacity="0.28" strokeWidth="1.4" />
            <line x1="2.5" y1="0" x2="2.5" y2="40" stroke="#fff" strokeOpacity="0.6" strokeWidth="1" />
            <circle cx="15" cy="12" r="1.3" fill="#c9b08e" opacity="0.55" />
            <circle cx="15" cy="32" r="0.9" fill="#d6c09f" opacity="0.5" />
          </pattern>
          <linearGradient id="xm-brickShade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0.28" />
            <stop offset="0.25" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.15" />
          </linearGradient>
          <clipPath id="xm-body"><rect x={330} y={262} width={340} height={240} /></clipPath>
          <linearGradient id="xm-firebox" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a0b06" />
            <stop offset="1" stopColor="#4a2112" />
          </linearGradient>
          <radialGradient id="xm-fireGlow" cx="0.5" cy="0.75" r="0.6">
            <stop offset="0" stopColor="#ffb347" stopOpacity="0.9" />
            <stop offset="0.5" stopColor="#ff7a1a" stopOpacity="0.35" />
            <stop offset="1" stopColor="#ff7a1a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="xm-roomGlow" cx="0.5" cy="0.62" r="0.55">
            <stop offset="0" stopColor="#ff9a3c" stopOpacity="0.32" />
            <stop offset="1" stopColor="#ff9a3c" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="xm-flameOuter" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ff5a14" />
            <stop offset="0.6" stopColor="#ff8f1f" />
            <stop offset="1" stopColor="#ffb63a" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="xm-flameMid" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ffb02e" />
            <stop offset="1" stopColor="#ffe17a" />
          </linearGradient>
          <linearGradient id="xm-mantel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7a4428" />
            <stop offset="1" stopColor="#4c2716" />
          </linearGradient>
          <radialGradient id="xm-wood" cx="0.5" cy="0.35" r="0.75">
            <stop offset="0" stopColor="#c98a4f" />
            <stop offset="0.7" stopColor="#a8693a" />
            <stop offset="1" stopColor="#8a5128" />
          </radialGradient>
          <radialGradient id="xm-floorShade" cx="0.5" cy="0.2" r="0.8">
            <stop offset="0" stopColor="#ffb867" stopOpacity="0.25" />
            <stop offset="1" stopColor="#3a1d0b" stopOpacity="0.25" />
          </radialGradient>
          <clipPath id="xm-floorClip"><path d={FLOOR} /></clipPath>
          <clipPath id="xm-glass"><rect x={134} y={156} width={112} height={212} /></clipPath>
          <linearGradient id="xm-night" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#16244a" />
            <stop offset="1" stopColor="#3d5888" />
          </linearGradient>
          <pattern id="xm-plaid" width="56" height="56" patternUnits="userSpaceOnUse">
            <rect width="56" height="56" fill="#b52531" />
            <rect x="0" y="20" width="56" height="16" fill="#8d1622" opacity="0.85" />
            <rect x="20" y="0" width="16" height="56" fill="#8d1622" opacity="0.6" />
            <rect x="0" y="26" width="56" height="3" fill="#1f4a2f" opacity="0.9" />
            <rect x="26" y="0" width="3" height="56" fill="#1f4a2f" opacity="0.8" />
            <rect x="0" y="8" width="56" height="1.5" fill="#f2c94c" opacity="0.7" />
            <rect x="8" y="0" width="1.5" height="56" fill="#f2c94c" opacity="0.6" />
            <rect x="0" y="46" width="56" height="1.5" fill="#f6efe2" opacity="0.55" />
            <rect x="46" y="0" width="1.5" height="56" fill="#f6efe2" opacity="0.5" />
          </pattern>
          <pattern id="xm-knit" width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M0 0 L 3 4 L 6 0" fill="none" stroke="#000" strokeOpacity="0.12" strokeWidth="1" />
          </pattern>
          <linearGradient id="xm-stockShade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0.12" />
            <stop offset="0.6" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.22" />
          </linearGradient>
        </defs>

        <Floor />

        {/* Pared */}
        <path d="M84 36 Q 84 28 92 28 L 908 28 Q 916 28 916 36 L 916 500 L 84 500 Z" fill="url(#xm-wall)" />
        <path d="M84 36 Q 84 28 92 28 L 908 28 Q 916 28 916 36 L 916 500 L 84 500 Z" fill="url(#xm-bead)" />
        <rect x={916} y={34} width={10} height={466} fill="#d9c8ad" />
        <path d="M916 28 L 926 34 L 926 500 L 916 500 Z" fill="#cdb898" />
        <rect x={84} y={28} width={832} height={16} rx={6} fill="#fbf7ef" />
        <rect x={84} y={42} width={832} height={3} fill="#000" opacity={0.05} />
        <rect x={84} y={404} width={832} height={8} fill="#f8f2e7" />
        <rect x={84} y={411} width={832} height={2} fill="#000" opacity={0.06} />
        <rect x={84} y={470} width={832} height={30} fill="#f6f0e4" />
        <rect x={84} y={470} width={832} height={3} fill="#fff" />
        {/* Sombra donde la pared toca el piso */}
        <rect x={84} y={496} width={842} height={10} fill="#000" opacity={0.12} filter="url(#xm-blur)" />

        <WindowSnow />
        <Wreath />
        <g>
          <rect x={447} y={164} width={106} height={42} rx={3} fill="#4b2a18" />
          <rect x={452} y={169} width={96} height={32} rx={2} fill="#fbf8f1" />
          <text x={500} y={194} textAnchor="middle" fontFamily="'Fraunces Variable', Georgia, serif" fontStyle="italic" fontWeight={700} fontSize={24} fill="#2a1d14">{year}</text>
        </g>

        {/* Chimenea */}
        <ellipse cx={500} cy={520} rx={210} ry={16} fill="#000" opacity={0.25} filter="url(#xm-blur)" />
        <Bricks />
        <path d="M398 502 L 398 378 Q 398 322 452 318 L 548 318 Q 602 322 602 378 L 602 502 Z" fill="#b8573d" />
        <path d="M408 502 L 408 380 Q 408 332 456 328 L 544 328 Q 592 332 592 380 L 592 502 Z" fill="url(#xm-firebox)" />
        <path d="M420 500 L 420 384 Q 420 344 460 340 L 540 340 Q 580 344 580 384 L 580 500 Z" fill="#000" opacity={0.25} />

        {/* Fuego */}
        <g>
          <ellipse cx={500} cy={448} rx={95} ry={70} fill="url(#xm-fireGlow)" className="xmas-glow" />
          <rect x={432} y={478} width={136} height={8} rx={4} fill="#2b1a12" />
          {[440, 455, 470, 485, 500, 515, 530, 545, 560].map((x, i) => (
            <circle key={x} cx={x} cy={482} r={5 + (i % 3)} fill={i % 2 ? '#ff7a1a' : '#ffb347'} className="xmas-twinkle" style={{ animationDuration: '1.6s', animationDelay: `${i * 0.21}s` }} />
          ))}
          {[
            { x: 468, s: 0.8, d: 0 }, { x: 532, s: 0.85, d: 0.35 }, { x: 500, s: 1.05, d: 0.15 }, { x: 485, s: 0.7, d: 0.55 }, { x: 517, s: 0.72, d: 0.75 },
          ].map((f, i) => (
            <g key={i} transform={`translate(${f.x} 478) scale(${f.s})`}>
              <path className="xmas-flame" style={{ animationDelay: `${f.d}s` }} d="M0 0 C -34 -6 -36 -58 -6 -112 C -2 -84 14 -78 10 -60 C 26 -70 30 -88 26 -98 C 44 -64 38 -8 0 0 Z" fill="url(#xm-flameOuter)" />
              <path className="xmas-flame" style={{ animationDelay: `${f.d + 0.2}s`, animationDuration: '1.1s' }} d="M0 0 C -20 -4 -22 -40 -2 -74 C 2 -56 12 -50 10 -40 C 22 -52 22 -30 20 -24 C 26 -14 16 -2 0 0 Z" fill="url(#xm-flameMid)" />
              <path className="xmas-flame" style={{ animationDelay: `${f.d + 0.4}s`, animationDuration: '0.9s' }} d="M0 0 C -9 -3 -10 -22 0 -38 C 9 -22 9 -3 0 0 Z" fill="#fff6c2" />
            </g>
          ))}
          {/* Troncos */}
          <g>
            <rect x={436} y={474} width={132} height={20} rx={10} fill="#5b3420" transform="rotate(-6 500 484)" />
            <rect x={432} y={476} width={136} height={20} rx={10} fill="#6d4128" transform="rotate(7 500 486)" />
            <ellipse cx={438} cy={478} rx={7} ry={10} fill="#c69a6a" transform="rotate(7 500 486)" />
            <ellipse cx={438} cy={478} rx={3.5} ry={5} fill="none" stroke="#8a5f3a" strokeWidth={1.2} transform="rotate(7 500 486)" />
            <ellipse cx={565} cy={471} rx={7} ry={10} fill="#b88b5c" transform="rotate(-6 500 484)" />
            <path d="M450 490 L 560 486" stroke="#3d2214" strokeWidth={1.4} opacity={0.6} />
          </g>
          {[452, 478, 500, 522, 546, 466, 534].map((x, i) => (
            <circle key={`e${x}`} cx={x} cy={455} r={1.6 + (i % 2)} fill="#ffcf6b" className="xmas-ember"
              style={{ animationDelay: `${i * 0.47}s`, animationDuration: `${2.4 + (i % 3) * 0.6}s`, ['--dx' as string]: `${(i % 2 ? 1 : -1) * (4 + i * 2)}px` }} />
          ))}
        </g>

        {/* Hogar de piedra */}
        <rect x={312} y={498} width={376} height={22} rx={3} fill="#ece4d6" />
        <rect x={312} y={514} width={376} height={8} rx={2} fill="#cfc4b2" />
        {[360, 420, 480, 540, 600, 655].map((x) => <line key={x} x1={x} y1={499} x2={x - 4} y2={514} stroke="#c7bba7" strokeWidth={1.2} />)}

        {/* Repisa */}
        <rect x={296} y={250} width={408} height={18} rx={3} fill="#000" opacity={0.18} filter="url(#xm-blur)" />
        <rect x={292} y={238} width={416} height={24} rx={4} fill="url(#xm-mantel)" />
        <rect x={292} y={238} width={416} height={5} rx={2} fill="#8f5634" />
        <Garland />
        <Lights />
        {STOCKING_X.map((x, i) => (
          <Stocking key={x} x={x} i={i} color={color} letter={inStockings[i]} hasLetter={Boolean(inStockings[i])} name={i === 2 ? ownerName : undefined}
            onClick={onStockingClick ? () => onStockingClick(i) : undefined} sway />
        ))}

        <Poinsettia x={268} y={452} />
        <Poinsettia x={732} y={452} flip />
        <Tree />

        <Rug />

        {/* Mesa de centro */}
        <g>
          <ellipse cx={500} cy={676} rx={120} ry={14} fill="#000" opacity={0.22} filter="url(#xm-blur)" />
          {([[420, 610], [580, 610], [446, 626], [554, 626]] as const).map(([x, y], i) => (
            <path key={i} d={`M${x - 5} ${y} L ${x + 5} ${y} L ${x + 3} ${y + 52} L ${x - 3} ${y + 52} Z`} fill="#4c2a17" />
          ))}
          <ellipse cx={500} cy={606} rx={136} ry={28} fill="#5a311b" />
          <ellipse cx={500} cy={600} rx={136} ry={28} fill="#8a522f" />
          <ellipse cx={500} cy={598} rx={126} ry={23} fill="#9a5e37" />
          <ellipse cx={470} cy={592} rx={70} ry={10} fill="#ffd49a" opacity={0.18} />
          {!clearTable && (
            <g>
              <ellipse cx={470} cy={598} rx={30} ry={8} fill="#f7f4ee" stroke="#d8cfc0" />
              {[[458, 592], [472, 594], [484, 591], [466, 588]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={8} ry={4.5} fill="#c98a45" stroke="#9e6327" strokeWidth={0.8} />)}
              <rect x={534} y={560} width={20} height={36} rx={3} fill="#fbfbfa" opacity={0.95} />
              <rect x={534} y={560} width={20} height={8} rx={2} fill="#e9eef1" />
              <rect x={537} y={566} width={4} height={26} rx={2} fill="#fff" />
              <g transform="translate(486 600) rotate(-6)">
                <rect x={0} y={-10} width={48} height={22} rx={1.5} fill="#fbf8f1" stroke="#d9cdb7" strokeWidth={0.8} />
                <text x={24} y={5} textAnchor="middle" fontFamily="Caveat, cursive" fontSize={11} fontWeight={600} fill="#3b2a1d">Para Santa</text>
              </g>
            </g>
          )}
          {extra > 0 && (
            <g transform="translate(590 592)">
              <rect x={-14} y={-12} width={34} height={24} rx={2} fill="#f3ebdd" stroke="#c9b9a0" transform="rotate(8)" />
              <rect x={-18} y={-14} width={34} height={24} rx={2} fill="#f5d2d0" stroke="#c9a5a2" transform="rotate(-6)" />
              <circle cx={20} cy={-16} r={11} fill="#c42a3a" />
              <text x={20} y={-12} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff" fontFamily="'Inter Variable', sans-serif">+{extra}</text>
            </g>
          )}
        </g>

        {/* Luz cálida del fuego sobre toda la sala */}
        {night && <rect x={0} y={0} width={W} height={H} fill="#0b1430" opacity={0.32} style={{ mixBlendMode: 'multiply' }} />}
        <ellipse cx={500} cy={470} rx={420} ry={300} fill="url(#xm-roomGlow)" className="xmas-glow" style={{ mixBlendMode: 'screen' }} />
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
