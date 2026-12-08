import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from './Button'

/** Muestra un valor largo (un enlace) con un botón para copiarlo. */
export function CopyField({ label, value }: { label: string; value: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setState('copied')
    } catch {
      setState('failed')
    }
    window.setTimeout(() => setState('idle'), 2500)
  }

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex gap-2">
        <input
          readOnly
          value={value}
          aria-label={label}
          onFocus={(e) => e.currentTarget.select()}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-sunken px-3 text-sm text-ink"
        />
        <Button variant="secondary" onClick={copy} aria-label="Copiar enlace">
          {state === 'copied' ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {state === 'copied' ? 'Copiado' : 'Copiar'}
        </Button>
      </div>
      {state === 'failed' && (
        <p role="alert" className="text-sm text-danger">
          No se pudo copiar automáticamente. Selecciona el enlace y cópialo a mano.
        </p>
      )}
    </div>
  )
}
