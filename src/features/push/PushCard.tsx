import { useEffect, useState } from 'react'
import { BellOff, BellRing, Share, Smartphone } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/cn'
import { disablePush, enablePush, getPushState, sendTestPush, type PushState } from './push'

/** Tarjeta para activar las notificaciones push en este dispositivo. */
export function PushCard({ userId, compact = false, onDismiss }: { userId: string; compact?: boolean; onDismiss?: () => void }) {
  const [state, setState] = useState<PushState | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    let alive = true
    void getPushState().then((s) => alive && setState(s))
    return () => { alive = false }
  }, [])

  if (!state || (compact && state !== 'off')) return null

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error && e.message ? e.message : 'No se pudo completar. Intenta de nuevo.' })
    } finally {
      setBusy(false)
    }
  }

  const icon = state === 'on' ? BellRing : state === 'needs-install' ? Smartphone : state === 'denied' || state === 'unsupported' ? BellOff : BellRing

  const Icon = icon
  return (
    <section className={cn('rounded-card border p-5', state === 'on' ? 'border-forest/30 bg-forest-soft' : 'border-bronze/40 bg-bronze-soft')}>
      <div className="flex items-start gap-4">
        <span className={cn('grid size-11 shrink-0 place-items-center rounded-full', state === 'on' ? 'bg-forest text-forest-ink' : 'bg-bronze text-white')}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-3">
          {state === 'on' && (
            <>
              <div>
                <h2 className="font-serif text-xl">Notificaciones activadas</h2>
                <p className="text-sm text-ink-soft">Te avisaremos en este dispositivo aunque la app esté cerrada.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" loading={busy} onClick={() => run(async () => {
                  const n = await sendTestPush()
                  setMsg(n > 0 ? { tone: 'success', text: 'Listo, te mandamos una notificación de prueba.' } : { tone: 'error', text: 'No encontramos este dispositivo. Desactiva y vuelve a activar.' })
                })}>Enviar prueba</Button>
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(async () => { await disablePush(); setState('off') })}>Desactivar</Button>
              </div>
            </>
          )}
          {state === 'off' && (
            <>
              <div>
                <h2 className="font-serif text-xl">Activa las notificaciones</h2>
                <p className="text-sm text-ink-soft">Entérate al momento de comentarios, me gusta, cartas, reuniones y anuncios del club, aunque no tengas la app abierta.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" loading={busy} onClick={() => run(async () => {
                  const s = await enablePush(userId)
                  setState(s)
                  if (s === 'on') setMsg({ tone: 'success', text: '¡Listo! Ya recibirás las notificaciones en este dispositivo.' })
                })}>Activar notificaciones</Button>
                {onDismiss && <Button size="sm" variant="ghost" onClick={onDismiss}>Ahora no</Button>}
              </div>
            </>
          )}
          {state === 'needs-install' && (
            <div>
              <h2 className="font-serif text-xl">Instala la app para recibir avisos</h2>
              <p className="text-sm text-ink-soft">
                En iPhone, las notificaciones funcionan con la app en tu pantalla de inicio: toca <Share className="inline size-4 align-[-3px]" aria-label="Compartir" /> <strong>Compartir</strong> en Safari → <strong>Agregar a inicio</strong>, ábrela desde ahí y vuelve a esta página.
              </p>
            </div>
          )}
          {state === 'denied' && (
            <div>
              <h2 className="font-serif text-xl">Las notificaciones están bloqueadas</h2>
              <p className="text-sm text-ink-soft">Las bloqueaste para este sitio. Permítelas en los ajustes del navegador (el candado junto a la dirección o Ajustes → Notificaciones) y recarga.</p>
            </div>
          )}
          {state === 'unsupported' && (
            <div>
              <h2 className="font-serif text-xl">Este navegador no admite notificaciones</h2>
              <p className="text-sm text-ink-soft">Prueba con Chrome, Edge, Firefox o Safari actualizado.</p>
            </div>
          )}
          {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
        </div>
      </div>
    </section>
  )
}
