/** Opciones del sobre y de la chimenea. Las llaves coinciden con los CHECK de la tabla letters / fireplaces. */

export type EnvelopeShape = 'classic' | 'square' | 'long' | 'postcard'
export type EnvelopePaper = 'cotton' | 'linen' | 'pearl' | 'kraft' | 'airmail'
export type EnvelopeColor =
  | 'cream' | 'rose' | 'peach' | 'butter' | 'sage' | 'mint' | 'sky' | 'cobalt' | 'lavender' | 'plum' | 'berry' | 'navy'
export type EnvelopeSeal = 'wax' | 'ribbon' | 'stamp' | 'star'
export type StockingColor = 'orange' | 'red' | 'mustard' | 'teal' | 'cobalt' | 'purple' | 'pink' | 'ivory'

export interface EnvelopeDesign {
  shape: EnvelopeShape
  paper: EnvelopePaper
  color: EnvelopeColor
  seal: EnvelopeSeal
}

export const DEFAULT_DESIGN: EnvelopeDesign = { shape: 'classic', paper: 'cotton', color: 'rose', seal: 'wax' }

export const SHAPES: { key: EnvelopeShape; label: string; ratio: number }[] = [
  { key: 'classic', label: 'Clásico', ratio: 1.45 },
  { key: 'square', label: 'Cuadrado', ratio: 1.05 },
  { key: 'long', label: 'Alargado', ratio: 2.15 },
  { key: 'postcard', label: 'Postal', ratio: 1.5 },
]

export const PAPERS: { key: EnvelopePaper; label: string; hint: string }[] = [
  { key: 'cotton', label: 'Algodón', hint: 'mate y suave' },
  { key: 'linen', label: 'Lino', hint: 'textura tejida' },
  { key: 'pearl', label: 'Perlado', hint: 'brillo tornasol' },
  { key: 'kraft', label: 'Kraft', hint: 'fibras rústicas' },
  { key: 'airmail', label: 'Correo aéreo', hint: 'borde a rayas' },
]

export const COLORS: { key: EnvelopeColor; label: string; hex: string; dark?: boolean }[] = [
  { key: 'cream', label: 'Crema', hex: '#f3ebdd' },
  { key: 'rose', label: 'Rosa', hex: '#f5d2d0' },
  { key: 'peach', label: 'Durazno', hex: '#f2a77c' },
  { key: 'butter', label: 'Mantequilla', hex: '#f2cd55' },
  { key: 'sage', label: 'Salvia', hex: '#b9d99d' },
  { key: 'mint', label: 'Menta', hex: '#71c3aa' },
  { key: 'sky', label: 'Cielo', hex: '#93c8ec' },
  { key: 'cobalt', label: 'Cobalto', hex: '#4a72c4', dark: true },
  { key: 'lavender', label: 'Lavanda', hex: '#c7b3ec' },
  { key: 'plum', label: 'Ciruela', hex: '#874c9b', dark: true },
  { key: 'berry', label: 'Frambuesa', hex: '#d64a3e', dark: true },
  { key: 'navy', label: 'Noche', hex: '#22385f', dark: true },
]

export const SEALS: { key: EnvelopeSeal; label: string }[] = [
  { key: 'wax', label: 'Sello de cera' },
  { key: 'ribbon', label: 'Listón' },
  { key: 'stamp', label: 'Timbre postal' },
  { key: 'star', label: 'Estrella dorada' },
]

export const STOCKING_COLORS: { key: StockingColor; label: string; hex: string }[] = [
  { key: 'orange', label: 'Mandarina', hex: '#e2612f' },
  { key: 'red', label: 'Rojo correo', hex: '#c42a3a' },
  { key: 'mustard', label: 'Mostaza', hex: '#e5ad2b' },
  { key: 'teal', label: 'Pino', hex: '#2c8a78' },
  { key: 'cobalt', label: 'Cobalto', hex: '#3460b0' },
  { key: 'purple', label: 'Violeta', hex: '#9459cf' },
  { key: 'pink', label: 'Chicle', hex: '#ec8fa7' },
  { key: 'ivory', label: 'Marfil', hex: '#efe8da' },
]

export const colorHex = (c: EnvelopeColor) => COLORS.find((x) => x.key === c)?.hex ?? '#f3ebdd'
export const isDarkColor = (c: EnvelopeColor) => Boolean(COLORS.find((x) => x.key === c)?.dark)
export const stockingHex = (c: StockingColor) => STOCKING_COLORS.find((x) => x.key === c)?.hex ?? '#c42a3a'

/** "Sobre clásico, papel algodón color rosa, sello de cera" */
export function describeDesign(d: EnvelopeDesign): string {
  const shape = d.shape === 'postcard' ? 'Postal' : `Sobre ${SHAPES.find((s) => s.key === d.shape)?.label.toLowerCase()}`
  const paper = PAPERS.find((p) => p.key === d.paper)?.label.toLowerCase()
  const color = COLORS.find((c) => c.key === d.color)?.label.toLowerCase()
  const seal = SEALS.find((s) => s.key === d.seal)?.label.toLowerCase()
  return `${shape}, papel ${paper} color ${color}, ${seal}`
}

/** Mezcla un color hacia negro (t<0) o blanco (t>0). */
export function shade(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t))
  return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

/** Ligas de búsqueda para escuchar la canción completa (sin APIs ni claves). */
export function songLinks(title: string, artist?: string | null) {
  const q = encodeURIComponent([title, artist].filter(Boolean).join(' '))
  return {
    spotify: `https://open.spotify.com/search/${q}`,
    apple: `https://music.apple.com/mx/search?term=${q}`,
    youtube: `https://www.youtube.com/results?search_query=${q}`,
  }
}

// ---------------------------------------------------------------- decoración de la sala

export type WallColor = 'cream' | 'sage' | 'blush' | 'mist' | 'forest' | 'wine'
export type RugColor = 'red' | 'green' | 'blue' | 'purple'
export type LightStyle = 'multi' | 'warm' | 'icy' | 'classic'

export interface FireplaceDecor {
  stocking: StockingColor
  wall: WallColor
  rug: RugColor
  lights: LightStyle
}

export const DEFAULT_DECOR: FireplaceDecor = { stocking: 'red', wall: 'cream', rug: 'red', lights: 'multi' }

/** `tint` multiplica la pared horneada (conserva textura y sombras); `swatch` es lo que se ve en el botón. */
export const WALL_COLORS: { key: WallColor; label: string; tint: string | null; swatch: string }[] = [
  { key: 'cream', label: 'Crema', tint: null, swatch: '#f1e8d8' },
  { key: 'sage', label: 'Salvia', tint: '#c6d8c0', swatch: '#b9cdb2' },
  { key: 'blush', label: 'Rosa empolvado', tint: '#f2cfc8', swatch: '#e9bcb3' },
  { key: 'mist', label: 'Azul niebla', tint: '#c3d2e4', swatch: '#b0c3da' },
  { key: 'forest', label: 'Verde bosque', tint: '#6f957b', swatch: '#4f7a5e' },
  { key: 'wine', label: 'Vino', tint: '#b76b72', swatch: '#8f3f48' },
]

/** `hue` reemplaza el tono rojo de los cuadros conservando la luz y el tejido. */
export const RUG_COLORS: { key: RugColor; label: string; hue: string | null; swatch: string }[] = [
  { key: 'red', label: 'Rojo', hue: null, swatch: '#b5232f' },
  { key: 'green', label: 'Verde pino', hue: '#1f8a4c', swatch: '#24613d' },
  { key: 'blue', label: 'Azul marino', hue: '#2457b8', swatch: '#243f7a' },
  { key: 'purple', label: 'Ciruela', hue: '#7a3fb0', swatch: '#5a2f78' },
]

export const LIGHT_STYLES: { key: LightStyle; label: string; colors: string[]; star: string }[] = [
  { key: 'multi', label: 'Multicolor', colors: ['#ff5a4f', '#ffd447', '#58e08a', '#5aa9ff', '#ffa040', '#ff7ac0'], star: '#ffd25a' },
  { key: 'warm', label: 'Cálidas', colors: ['#ffd27a', '#ffe7b0', '#ffc35c', '#fff1cf'], star: '#ffd25a' },
  { key: 'icy', label: 'Hielo', colors: ['#8fd0ff', '#d6efff', '#6fb4ff', '#f2fbff'], star: '#cfeaff' },
  { key: 'classic', label: 'Rojo y verde', colors: ['#ff4b4b', '#43d27a', '#ff4b4b', '#f6d36b', '#43d27a'], star: '#ffd25a' },
]

export const lightColors = (s: LightStyle) => LIGHT_STYLES.find((x) => x.key === s) ?? LIGHT_STYLES[0]!
