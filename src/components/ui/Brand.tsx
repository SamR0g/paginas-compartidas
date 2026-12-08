import { cn } from '@/utils/cn'

/** Marca: libro abierto sobre verde bosque + nombre en serif. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={cn('size-9', className)} role="img" aria-label="Páginas Compartidas">
      <rect width="512" height="512" rx="112" fill="#24473a" />
      <g transform="translate(256 262)">
        <path d="M-20 -104 C-62 -122 -128 -122 -176 -100 L-176 98 C-128 76 -62 76 -20 94 Z" fill="#f6f1e6" />
        <path d="M20 -104 C62 -122 128 -122 176 -100 L176 98 C128 76 62 76 20 94 Z" fill="#e8dfc8" />
        <path d="M-20 -104 L-20 94 L20 94 L20 -104 Z" fill="#8c6a3f" />
      </g>
    </svg>
  )
}

export function Brand({ className, stacked = false }: { className?: string; stacked?: boolean }) {
  return (
    <div className={cn('flex items-center gap-3', stacked && 'flex-col text-center', className)}>
      <BrandMark className={stacked ? 'size-14' : 'size-9'} />
      <span className="font-serif text-xl font-semibold leading-none tracking-tight">Páginas Compartidas</span>
    </div>
  )
}
