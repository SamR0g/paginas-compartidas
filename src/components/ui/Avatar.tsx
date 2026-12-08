import { useState } from 'react'
import { cn } from '@/utils/cn'
import { initials } from '@/utils/format'

const sizes = {
  sm: 'size-9 text-xs',
  md: 'size-12 text-sm',
  lg: 'size-24 text-2xl',
  xl: 'size-32 text-3xl',
} as const

/** Muestra la foto si existe; si no (o si falla la carga), las iniciales sobre verde bosque. */
export function Avatar({
  name,
  url,
  size = 'md',
  className,
}: {
  name: string
  url?: string | null
  size?: keyof typeof sizes
  className?: string
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = Boolean(url) && failedUrl !== url

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full',
        'bg-forest-soft font-serif font-semibold text-forest ring-2 ring-surface',
        sizes[size],
        className,
      )}
    >
      {showImage ? (
        <img
          src={url ?? undefined}
          alt={`Foto de ${name}`}
          className="size-full object-cover"
          onError={() => setFailedUrl(url ?? null)}
        />
      ) : (
        <span aria-hidden>{initials(name)}</span>
      )}
    </span>
  )
}
