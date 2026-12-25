import { useEffect } from 'react'
import { Link, useRouteError } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { Brand } from '@/components/ui/Brand'
import { FullScreenLoader } from '@/components/ui/Spinner'
import { isChunkLoadError, reloadOnce } from './updates'

/** Pantalla de error de las rutas. Si es por una versión nueva publicada, recarga sola. */
export function RouteError() {
  const error = useRouteError()
  const chunk = isChunkLoadError(error)
  useEffect(() => {
    if (chunk) reloadOnce()
  }, [chunk])

  if (chunk) return <FullScreenLoader />

  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-6 text-ink">
      <div className="max-w-sm space-y-5 text-center">
        <Brand />
        <h1 className="font-serif text-2xl">Algo salió mal</h1>
        <p className="text-ink-soft">No pudimos mostrar esta página. Intenta recargar; si sigue pasando, avísale a quien administra el club.</p>
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => window.location.reload()} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-forest px-6 font-medium text-forest-ink shadow-soft">
            <RefreshCw className="size-4" aria-hidden /> Recargar
          </button>
          <Link to="/" reloadDocument className="min-h-12 content-center rounded-full border border-line px-6 font-medium hover:bg-sunken">Ir al inicio</Link>
        </div>
      </div>
    </main>
  )
}
