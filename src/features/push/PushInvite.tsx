import { useEffect } from 'react'
import { syncPush } from './push'

/** Mantiene al día la suscripción push de este dispositivo si ya estaban activadas (no muestra nada). */
export function PushInvite({ userId }: { userId: string }) {
  useEffect(() => { void syncPush(userId) }, [userId])
  return null
}
