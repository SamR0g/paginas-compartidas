import { cn } from '@/utils/cn'

/** Emblema del club (recortado y cuadrado) para espacios pequeños. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <img
      src="/icons/icon-192.png"
      alt="Páginas Compartidas"
      width={192}
      height={192}
      className={cn('size-9 rounded-xl object-cover', className)}
    />
  )
}

/** Logo completo del club (emblema + "Club de lectura"). Fondo beige propio, redondeado. */
export function BrandLogo({ className, priority = false }: { className?: string; priority?: boolean }) {
  return (
    <img
      src="/logo.png"
      alt="Páginas Compartidas · Club de lectura"
      width={400}
      height={522}
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
      className={cn('h-auto w-48 rounded-3xl shadow-lift', className)}
    />
  )
}

export function Brand({ className, stacked = false }: { className?: string; stacked?: boolean }) {
  if (stacked) return <BrandLogo className={className} />
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <BrandMark />
      <span className="font-serif text-xl font-semibold leading-none tracking-tight">Páginas Compartidas</span>
    </div>
  )
}
