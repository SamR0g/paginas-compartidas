import { useEffect, useState } from 'react'
import { Bell, BellOff } from 'lucide-react'
import { Spinner } from '@/components/ui/Spinner'
import { cn } from '@/utils/cn'
import { disablePush, enablePush, getPushState, type PushState } from './push'

const HINTS: Partial<Record<PushState, string>> = {
  'needs-install': 'En iPhone: Safari → Compartir → Agregar a inicio, y abre la app desde ahí.',
  denied: 'Bloqueaste las notificaciones. Permítelas en los ajustes del navegador y recarga.',
  unsupported: 'Este navegador no admite notificaciones push.',
}

/** Botón discreto para activar o desactivar las notificaciones push en este dispositivo. */
export function PushToggle({ userId }: { userId: string }) {
  const [state, setState] = useState<PushState | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    void getPushState().then((s) => alive && setState(s))
    return () => { alive = false }
  }, [])

  const on = state === 'on'
  const available = state === 'on' || state === 'off'

  async function toggle() {
    if (!state) return
    if (!available) {
      setNote(note ? null : HINTS[state] ?? null)
      return
    }
    setBusy(true)
    setNote(null)
    try {
      if (on) {
        await disablePush()
        setState('off')
      } else {
        const s = await enablePush(userId)
        setState(s)
        if (s !== 'on') setNote(HINTS[s] ?? 'No se activaron las notificaciones.')
      }
    } catch (e) {
      setNote(e instanceof Error && e.message ? e.message : 'No se pudo cambiar. Intenta de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => void toggle()}
        disabled={busy || !state}
        className={cn(
          'inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition',
          on ? 'border-forest/40 bg-forest-soft text-forest' : 'border-line text-ink-soft hover:bg-sunken hover:text-ink',
        )}
      >
        {busy ? <Spinner className="size-4" /> : on ? <Bell className="size-4" aria-hidden /> : <BellOff className="size-4" aria-hidden />}
        Push
        <span aria-hidden className={cn('relative h-5 w-9 rounded-full transition-colors', on ? 'bg-forest' : 'bg-line', state !== null && !available && 'opacity-50')}>
          <span className={cn('absolute top-0.5 size-4 rounded-full bg-white shadow transition-all', on ? 'left-[1.15rem]' : 'left-0.5')} />
        </span>
      </button>
      {note && (
        <p role="status" className="absolute right-0 top-full z-10 mt-2 w-64 rounded-xl border border-line bg-surface p-3 text-xs text-ink-soft shadow-lift">
          {note}
        </p>
      )}
    </div>
  )
}
