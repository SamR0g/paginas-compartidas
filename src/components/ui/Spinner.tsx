import { Loader2 } from 'lucide-react'
import { cn } from '@/utils/cn'
import { BrandLogo } from '@/components/ui/Brand'

export function Spinner({ className, label = 'Cargando' }: { className?: string; label?: string }) {
  return (
    <span role="status" className="inline-flex items-center">
      <Loader2 className={cn('size-5 animate-spin text-forest', className)} aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export function FullScreenLoader({ label = 'Cargando' }: { label?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper">
      <div className="flex flex-col items-center gap-5 text-ink-soft">
        <BrandLogo priority className="w-40 animate-pulse" />
        <Spinner className="size-6" label={label} />
      </div>
    </div>
  )
}
