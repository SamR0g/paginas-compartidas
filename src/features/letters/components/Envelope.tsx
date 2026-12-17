import { useId } from 'react'
import { cn } from '@/utils/cn'
import { colorHex, isDarkColor, shade, SHAPES, type EnvelopeDesign } from '../options'

/**
 * Sobre ilustrado en SVG. Se ve por la parte de atrás (la solapa y el cierre), como cuando
 * alguien te lo entrega. `open` voltea la solapa hacia arriba (para la animación de abrir).
 */
export function Envelope({ design, open = false, reserveFlap = false, className, title }: { design: EnvelopeDesign; open?: boolean; reserveFlap?: boolean; className?: string; title?: string }) {
  const uid = useId().replace(/:/g, '')
  const ratio = SHAPES.find((s) => s.key === design.shape)?.ratio ?? 1.45
  const w = 300
  const h = Math.round(w / ratio)
  const base = colorHex(design.color)
  const dark = isDarkColor(design.color)
  const kraft = design.paper === 'kraft'
  const paper = kraft ? mix(base, '#b8895a', 0.45) : base
  const line = dark ? shade(paper, 0.35) : shade(paper, -0.22)
  const tip = design.shape === 'long' ? h * 0.62 : h * 0.56
  const postcard = design.shape === 'postcard'
  const id = (k: string) => `${k}-${uid}`
  const top = open || reserveFlap ? tip + 8 : 8

  return (
    <svg
      viewBox={`-6 ${-top} ${w + 12} ${h + top + 22}`}
      className={cn('block overflow-visible', className)}
      style={{ aspectRatio: `${w + 12} / ${h + top + 22}` }}
      role="img"
      aria-label={title ?? 'Sobre de carta'}
    >
      <defs>
        <filter id={id('noise')} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency={kraft ? '0.9 0.06' : '0.85'} numOctaves={kraft ? 3 : 2} seed={4} />
          <feColorMatrix values={kraft ? '0 0 0 0 .35  0 0 0 0 .22  0 0 0 0 .1  0 0 0 .55 0' : '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .16 0'} />
          <feComposite in2="SourceAlpha" operator="in" />
        </filter>
        <pattern id={id('linen')} width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 0.5 H5 M0.5 0 V5" stroke={dark ? '#fff' : '#000'} strokeOpacity="0.09" strokeWidth="1" />
        </pattern>
        <linearGradient id={id('pearl')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd6f2" stopOpacity="0.55" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="0.5" stopColor="#c8f3ff" stopOpacity="0.55" />
          <stop offset="0.7" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="1" stopColor="#e6d4ff" stopOpacity="0.55" />
          <animateTransform attributeName="gradientTransform" type="translate" values="-0.6 0; 0.6 0; -0.6 0" dur="7s" repeatCount="indefinite" />
        </linearGradient>
        <pattern id={id('air')} width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="24" height="24" fill="#fbf7ee" />
          <rect width="8" height="24" fill="#d33a3a" />
          <rect x="12" width="8" height="24" fill="#2f5fb3" />
        </pattern>
        <linearGradient id={id('flap')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(paper, dark ? 0.08 : 0.06)} />
          <stop offset="1" stopColor={shade(paper, dark ? -0.06 : -0.05)} />
        </linearGradient>
        <radialGradient id={id('wax')} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#e2414b" />
          <stop offset="0.6" stopColor="#b51f2a" />
          <stop offset="1" stopColor="#7e1119" />
        </radialGradient>
        <linearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe48a" />
          <stop offset="0.5" stopColor="#e2aa2c" />
          <stop offset="1" stopColor="#ffd766" />
        </linearGradient>
        <filter id={id('soft')} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id={id('softer')} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.8" /></filter>
        <clipPath id={id('body')}><rect x={0} y={0} width={w} height={h} rx={7} /></clipPath>
      </defs>

      {/* Sombra */}
      <rect x={6} y={10} width={w - 6} height={h - 2} rx={8} fill="#000" opacity={0.22} filter={`url(#${id('soft')})`} />

      {/* Solapa abierta (queda detrás, hacia arriba) */}
      {open && !postcard && (
        <path d={`M0 0 L ${w / 2} ${-tip} L ${w} 0 Z`} fill={shade(paper, dark ? -0.12 : -0.1)} stroke={line} strokeWidth={1} />
      )}

      <g clipPath={`url(#${id('body')})`}>
        <rect x={0} y={0} width={w} height={h} fill={design.paper === 'airmail' ? `url(#${id('air')})` : paper} />
        {design.paper === 'airmail' && <rect x={9} y={9} width={w - 18} height={h - 18} rx={3} fill={paper} />}
        {postcard ? (
          <Postcard w={w} h={h} line={line} dark={dark} />
        ) : (
          <g>
            {/* Pliegues laterales e inferior */}
            <path d={`M0 0 L ${w * 0.47} ${h * 0.56} L 0 ${h} Z`} fill={shade(paper, dark ? 0.05 : -0.035)} />
            <path d={`M${w} 0 L ${w * 0.53} ${h * 0.56} L ${w} ${h} Z`} fill={shade(paper, dark ? 0.03 : -0.05)} />
            <path d={`M0 ${h} L ${w / 2} ${h * 0.5} L ${w} ${h} Z`} fill={shade(paper, dark ? -0.04 : -0.02)} />
            <path d={`M0 ${h} L ${w / 2} ${h * 0.5} L ${w} ${h}`} fill="none" stroke={line} strokeWidth={1} opacity={0.7} />
          </g>
        )}
        {design.paper === 'linen' && <rect x={0} y={0} width={w} height={h} fill={`url(#${id('linen')})`} />}
        {(design.paper === 'cotton' || kraft) && <rect x={0} y={0} width={w} height={h} filter={`url(#${id('noise')})`} opacity={kraft ? 0.9 : 1} />}
        {design.paper === 'pearl' && <rect x={0} y={0} width={w} height={h} fill={`url(#${id('pearl')})`} style={{ mixBlendMode: 'soft-light' }} />}
        {design.paper === 'pearl' && <rect x={0} y={0} width={w} height={h} fill={`url(#${id('pearl')})`} opacity={0.45} />}
        {/* Borde navideño punteado */}
        {design.paper !== 'airmail' && (
          <rect x={8} y={8} width={w - 16} height={h - 16} rx={4} fill="none" stroke="#c42a3a" strokeWidth={2.4} strokeDasharray="7 6" opacity={0.85} />
        )}
        {design.paper !== 'airmail' && (
          <rect x={8} y={8} width={w - 16} height={h - 16} rx={4} fill="none" stroke="#2c7a46" strokeWidth={2.4} strokeDasharray="7 6" strokeDashoffset={6.5} opacity={0.85} />
        )}
      </g>

      {/* Solapa cerrada */}
      {!open && !postcard && (
        <g>
          <path d={`M0 0 L ${w / 2} ${tip} L ${w} 0 Z`} fill="#000" opacity={0.12} transform="translate(0 3)" filter={`url(#${id('softer')})`} />
          <path d={`M1 1 L ${w / 2} ${tip} L ${w - 1} 1 Z`} fill={`url(#${id('flap')})`} stroke={line} strokeWidth={1} strokeLinejoin="round" />
          {design.paper === 'linen' && <path d={`M1 1 L ${w / 2} ${tip} L ${w - 1} 1 Z`} fill={`url(#${id('linen')})`} />}
          {design.paper === 'pearl' && <path d={`M1 1 L ${w / 2} ${tip} L ${w - 1} 1 Z`} fill={`url(#${id('pearl')})`} opacity={0.5} />}
          {(design.paper === 'cotton' || kraft) && <path d={`M1 1 L ${w / 2} ${tip} L ${w - 1} 1 Z`} filter={`url(#${id('noise')})`} />}
        </g>
      )}

      <Holly x={20} y={18} />
      <Holly x={w - 22} y={h - 20} flip />

      {!open && <Seal design={design} w={w} h={h} tip={tip} postcard={postcard} gold={id('gold')} wax={id('wax')} blur={id('softer')} />}
    </svg>
  )
}

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = [16, 8, 0].map((s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t))
  return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

function Holly({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} ${flip ? -1 : 1})`}>
      <path d="M0 0 C 6 -6 14 -4 18 2 C 14 2 14 6 16 9 C 10 8 8 12 6 14 C 4 8 0 6 0 0 Z" fill="#2f7a40" />
      <path d="M0 0 C -2 8 2 14 10 18 C 8 12 12 10 14 8" fill="#3a8c4a" transform="rotate(40)" />
      <circle cx={2} cy={2} r={3.2} fill="#c8202e" />
      <circle cx={7} cy={0} r={2.6} fill="#a8131f" />
    </g>
  )
}

function Postcard({ w, h, line, dark }: { w: number; h: number; line: string; dark: boolean }) {
  const ink = dark ? '#ffffffaa' : '#00000040'
  return (
    <g>
      <line x1={w * 0.55} y1={28} x2={w * 0.55} y2={h - 28} stroke={line} strokeWidth={1.4} />
      {[0.46, 0.6, 0.74].map((t) => <line key={t} x1={w * 0.6} y1={h * t} x2={w - 24} y2={h * t} stroke={ink} strokeWidth={1.4} />)}
      {[0.32, 0.44, 0.56, 0.68].map((t) => <line key={`m${t}`} x1={26} y1={h * t} x2={w * 0.5} y2={h * t} stroke={ink} strokeWidth={1} strokeDasharray="2 4" />)}
      <text x={28} y={h * 0.24} fontFamily="Caveat, cursive" fontSize={22} fontWeight={600} fill={dark ? '#fff' : '#5a3b28'}>¡Felices fiestas!</text>
    </g>
  )
}

function Stamp({ x, y }: { x: number; y: number }) {
  const dots = []
  for (let i = 0; i <= 10; i++) {
    dots.push(<circle key={`t${i}`} cx={x + i * 5} cy={y} r={1.6} fill="#000" />, <circle key={`b${i}`} cx={x + i * 5} cy={y + 58} r={1.6} fill="#000" />)
  }
  for (let i = 0; i <= 11; i++) {
    dots.push(<circle key={`l${i}`} cx={x} cy={y + i * 5.3} r={1.6} fill="#000" />, <circle key={`r${i}`} cx={x + 50} cy={y + i * 5.3} r={1.6} fill="#000" />)
  }
  return (
    <g transform="rotate(4 0 0)">
      <mask id={`stamp-${x}-${y}`} maskUnits="userSpaceOnUse">
        <rect x={x - 2} y={y - 2} width={54} height={62} fill="#fff" />
        {dots}
      </mask>
      <g mask={`url(#stamp-${x}-${y})`}>
        <rect x={x - 2} y={y - 2} width={54} height={62} fill="#fbf7ee" />
        <rect x={x + 4} y={y + 4} width={42} height={50} fill="#2c6e4a" />
        <path d={`M${x + 25} ${y + 10} L ${x + 38} ${y + 38} L ${x + 12} ${y + 38} Z`} fill="#4fa364" />
        <path d={`M${x + 25} ${y + 20} L ${x + 41} ${y + 46} L ${x + 9} ${y + 46} Z`} fill="#3d8e52" />
        <circle cx={x + 25} cy={y + 9} r={3} fill="#f2c94c" />
        <text x={x + 25} y={y + 52} textAnchor="middle" fontSize={7} fontWeight={700} fill="#fbf7ee" fontFamily="'Inter Variable', sans-serif">2026</text>
      </g>
      <g stroke="#3a3a3a" strokeOpacity={0.45} fill="none" strokeWidth={1.4}>
        <circle cx={x - 6} cy={y + 32} r={18} />
        <path d={`M${x - 40} ${y + 24} q 8 -5 16 0 t 16 0 t 16 0 M${x - 40} ${y + 32} q 8 -5 16 0 t 16 0 t 16 0 M${x - 40} ${y + 40} q 8 -5 16 0 t 16 0 t 16 0`} />
      </g>
    </g>
  )
}

function Seal({ design, w, h, tip, gold, wax, blur, postcard }: { design: EnvelopeDesign; w: number; h: number; tip: number; gold: string; wax: string; blur: string; postcard: boolean }) {
  // En la postal el cierre va donde iría el timbre.
  const cx = postcard ? w - 52 : w / 2
  const cy = postcard ? 50 : tip
  if (design.seal === 'wax') {
    let d = ''
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2
      const r = 27 + (i % 3 === 0 ? 3 : i % 2 ? -1 : 1.5)
      d += `${i ? 'L' : 'M'}${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r} `
    }
    return (
      <g>
        <path d={`${d}Z`} fill="#000" opacity={0.25} transform="translate(1.5 3)" filter={`url(#${blur})`} />
        <path d={`${d}Z`} fill={`url(#${wax})`} />
        <circle cx={cx} cy={cy} r={19} fill="none" stroke="#7e1119" strokeWidth={2} opacity={0.55} />
        <circle cx={cx} cy={cy} r={18} fill="none" stroke="#f17a80" strokeWidth={1} opacity={0.35} transform="translate(-1 -1)" />
        <path transform={`translate(${cx} ${cy}) scale(0.62)`} d="M0 -17 L 5 -5 L 17 -5 L 7 3 L 11 16 L 0 8 L -11 16 L -7 3 L -17 -5 L -5 -5 Z" fill="#8f141d" />
        <path transform={`translate(${cx - 0.8} ${cy - 0.8}) scale(0.62)`} d="M0 -17 L 5 -5 L 17 -5 L 7 3 L 11 16 L 0 8 L -11 16 L -7 3 L -17 -5 L -5 -5 Z" fill="#e2414b" opacity={0.5} />
        <ellipse cx={cx - 9} cy={cy - 10} rx={6} ry={3} fill="#fff" opacity={0.35} transform={`rotate(-30 ${cx - 9} ${cy - 10})`} />
      </g>
    )
  }
  if (design.seal === 'ribbon') {
    return (
      <g>
        <rect x={cx - 9} y={0} width={18} height={h} fill="#c42a3a" />
        <rect x={cx - 9} y={0} width={4} height={h} fill="#fff" opacity={0.2} />
        <g transform={`translate(${cx} ${cy})`}>
          <path d="M0 0 C -18 -22 -44 -16 -38 2 C -34 14 -12 8 0 0 Z" fill="#d43140" />
          <path d="M0 0 C 18 -22 44 -16 38 2 C 34 14 12 8 0 0 Z" fill="#d43140" />
          <path d="M-2 2 L -20 40 L -10 36 L -4 46 L 3 4 Z" fill="#a8131f" />
          <path d="M2 2 L 20 40 L 10 36 L 4 46 L -3 4 Z" fill="#a8131f" />
          <ellipse cx={0} cy={1} rx={8} ry={7} fill="#e2414b" />
          <path d="M-30 -4 C -22 -12 -12 -8 -5 -2" stroke="#ff9aa1" strokeWidth={1.6} fill="none" opacity={0.6} />
        </g>
      </g>
    )
  }
  if (design.seal === 'stamp') {
    return (
      <g>
        <Stamp x={w - 72} y={16} />
        {!postcard && <circle cx={cx} cy={cy} r={11} fill={`url(#${gold})`} stroke="#b9861f" strokeWidth={1} />}
        {!postcard && <path transform={`translate(${cx} ${cy}) scale(0.38)`} d="M0 -17 L 5 -5 L 17 -5 L 7 3 L 11 16 L 0 8 L -11 16 L -7 3 L -17 -5 L -5 -5 Z" fill="#fff8dc" />}
      </g>
    )
  }
  return (
    <g>
      <path transform={`translate(${cx + 1.5} ${cy + 3}) scale(1.55)`} d="M0 -17 L 5 -5 L 17 -5 L 7 3 L 11 16 L 0 8 L -11 16 L -7 3 L -17 -5 L -5 -5 Z" fill="#000" opacity={0.22} filter={`url(#${blur})`} />
      <path transform={`translate(${cx} ${cy}) scale(1.55)`} d="M0 -17 L 5 -5 L 17 -5 L 7 3 L 11 16 L 0 8 L -11 16 L -7 3 L -17 -5 L -5 -5 Z" fill={`url(#${gold})`} stroke="#c48d1e" strokeWidth={0.8} />
      <path transform={`translate(${cx - 5} ${cy - 8}) scale(0.5)`} d="M0 -10 L 2 -2 L 10 0 L 2 2 L 0 10 L -2 2 L -10 0 L -2 -2 Z" fill="#fff" opacity={0.85} />
    </g>
  )
}
