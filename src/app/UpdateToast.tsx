import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { applyUpdate, onUpdatePending, updatePending } from './updates'

/** Aviso discreto cuando hay una versión nueva; se aplica sola al cambiar de página o con el botón. */
export function UpdateToast() {
  const [show, setShow] = useState(updatePending)
  useEffect(() => onUpdatePending(setShow), [])
  if (!show) return null
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex justify-center px-4 lg:bottom-6">
      <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-line bg-surface py-2 pl-4 pr-2 text-sm shadow-lift">
        <span>Hay una versión nueva de la app</span>
        <button type="button" onClick={applyUpdate} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-forest px-4 font-medium text-forest-ink">
          <RefreshCw className="size-3.5" aria-hidden /> Actualizar
        </button>
      </div>
    </div>
  )
}
