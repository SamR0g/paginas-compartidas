import type { Challenge } from '@/types'

export type ChallengeStatus = 'upcoming' | 'active' | 'ended'

export function challengeStatus(c: Pick<Challenge, 'starts_on' | 'ends_on'>, today: string): ChallengeStatus {
  if (today < c.starts_on) return 'upcoming'
  if (today > c.ends_on) return 'ended'
  return 'active'
}

function dayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.floor(Date.UTC(y!, (m ?? 1) - 1, d ?? 1) / 86_400_000)
}

/** Racha actual: días consecutivos con avance que terminan hoy o ayer (aún se puede continuar hoy). */
export function currentStreak(days: string[], today: string): number {
  const set = new Set(days.map(dayNumber))
  let cursor = dayNumber(today)
  if (!set.has(cursor)) cursor -= 1
  let streak = 0
  while (set.has(cursor)) {
    streak += 1
    cursor -= 1
  }
  return streak
}
