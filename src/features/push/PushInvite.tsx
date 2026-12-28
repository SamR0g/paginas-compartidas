import { useEffect, useState } from 'react'
import { PushCard } from './PushCard'
import { syncPush } from './push'

const KEY = 'pc-push-invite-dismissed'

/** En el inicio: invita una vez a activar las notificaciones (solo si se pueden activar aquí). */
export function PushInvite({ userId }: { userId: string }) {
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(KEY) === '1' } catch { return false }
  })
  // Mantiene al día la suscripción de este dispositivo si ya estaban activadas.
  useEffect(() => { void syncPush(userId) }, [userId])
  if (dismissed) return null
  return (
    <PushCard
      userId={userId}
      compact
      onDismiss={() => {
        try { localStorage.setItem(KEY, '1') } catch { /* sin almacenamiento */ }
        setDismissed(true)
      }}
    />
  )
}
