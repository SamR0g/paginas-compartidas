import { WifiOff } from 'lucide-react'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'

/** Aviso persistente mientras no hay conexión. Los formularios deshabilitan "guardar". */
export function OfflineBanner() {
  const online = useOnlineStatus()
  if (online) return null
  return (
    <div role="status" className="pt-safe sticky top-0 z-50 flex items-center justify-center gap-2 bg-bronze px-4 py-2 text-center text-sm font-medium text-white">
      <WifiOff className="size-4 shrink-0" aria-hidden />
      Sin conexión. Los cambios no se guardarán hasta que vuelvas a conectarte.
    </div>
  )
}

export function OfflineScreen({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper px-6">
      <div className="max-w-sm text-center">
        <WifiOff className="mx-auto size-10 text-bronze" aria-hidden />
        <h1 className="mt-4 text-3xl">Estás sin conexión</h1>
        <p className="mt-3 text-ink-soft">
          Páginas Compartidas necesita internet para mostrarte la información del club. Cuando vuelvas a conectarte, todo
          seguirá donde lo dejaste.
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-6 inline-flex min-h-11 items-center rounded-full bg-forest px-6 font-medium text-forest-ink"
          >
            Reintentar
          </button>
        )}
      </div>
    </div>
  )
}
