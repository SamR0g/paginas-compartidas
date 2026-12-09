import type { InvitationRow } from '@/types'

export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired'

/**
 * Estado derivado de las fechas (no se guarda): así nunca queda desincronizado.
 * Prioridad: usada > revocada > caducada > pendiente.
 */
export function invitationStatus(
  inv: Pick<InvitationRow, 'accepted_at' | 'revoked_at' | 'expires_at'>,
  now: Date = new Date(),
): InvitationStatus {
  if (inv.accepted_at) return 'accepted'
  if (inv.revoked_at) return 'revoked'
  if (new Date(inv.expires_at).getTime() <= now.getTime()) return 'expired'
  return 'pending'
}

export const STATUS_LABELS: Record<InvitationStatus, string> = {
  pending: 'Pendiente',
  accepted: 'Usada',
  revoked: 'Revocada',
  expired: 'Caducada',
}

export const EXPIRATION_OPTIONS = [
  { days: 1, label: '1 día' },
  { days: 3, label: '3 días' },
  { days: 7, label: '7 días' },
  { days: 14, label: '14 días' },
  { days: 30, label: '30 días' },
  { days: 60, label: '60 días' },
] as const

/** Cuántas personas pueden crear su cuenta con un mismo enlace. */
export const USES_OPTIONS = [
  { uses: 1, label: 'Una sola persona' },
  { uses: 10, label: 'Hasta 10 personas' },
  { uses: 25, label: 'Hasta 25 personas' },
  { uses: 50, label: 'Hasta 50 personas' },
  { uses: 200, label: 'Hasta 200 personas' },
] as const

export function buildInvitationUrl(origin: string, token: string): string {
  return `${origin.replace(/\/$/, '')}/invitacion/${token}`
}

export function buildRecoveryUrl(origin: string, tokenHash: string): string {
  return `${origin.replace(/\/$/, '')}/recuperar?token=${encodeURIComponent(tokenHash)}`
}
