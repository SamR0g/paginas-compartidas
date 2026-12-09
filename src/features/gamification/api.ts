import { supabase } from '@/integrations/supabase/client'
import type { BadgeKey, Book, Challenge } from '@/types'
import type { LogRow } from './calendar'

export async function fetchBadges(userId: string): Promise<{ badge_key: BadgeKey; earned_at: string }[]> {
  const { data, error } = await supabase.from('user_badges').select('badge_key, earned_at').eq('user_id', userId)
  if (error) throw error
  return data as { badge_key: BadgeKey; earned_at: string }[]
}

const CHALLENGE_COLUMNS = 'id, title, description, goal_books, starts_on, ends_on, created_by, created_at'

export async function fetchChallenges(): Promise<Challenge[]> {
  const { data, error } = await supabase.from('challenges').select(CHALLENGE_COLUMNS).order('ends_on', { ascending: false }).limit(50)
  if (error) throw error
  return data as Challenge[]
}

export async function fetchMyChallengeIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase.from('challenge_participants').select('challenge_id').eq('user_id', userId)
  if (error) throw error
  return (data ?? []).map((r) => r.challenge_id as string)
}

export interface ChallengeParticipant {
  user_id: string
  full_name: string
  username: string | null
  avatar_path: string | null
  books_read: number
}

export async function fetchChallengeProgress(challengeId: string): Promise<ChallengeParticipant[]> {
  const { data, error } = await supabase.rpc('challenge_progress', { p_challenge_id: challengeId })
  if (error) throw error
  return (data ?? []) as ChallengeParticipant[]
}

export interface NewChallenge {
  title: string
  description: string | null
  goal_books: number
  starts_on: string
  ends_on: string
}

export async function createChallenge(userId: string, challenge: NewChallenge): Promise<void> {
  const { error } = await supabase.from('challenges').insert({ ...challenge, created_by: userId })
  if (error) throw error
}

export async function deleteChallenge(id: string): Promise<void> {
  const { error } = await supabase.from('challenges').delete().eq('id', id)
  if (error) throw error
}

export async function setParticipation(challengeId: string, userId: string, join: boolean): Promise<void> {
  if (join) {
    const { error } = await supabase.from('challenge_participants').insert({ challenge_id: challengeId, user_id: userId })
    if (error && error.code !== '23505') throw error
  } else {
    const { error } = await supabase.from('challenge_participants').delete().eq('challenge_id', challengeId).eq('user_id', userId)
    if (error) throw error
  }
}

export interface Stamp {
  book: Pick<Book, 'id' | 'title' | 'cover_url' | 'page_count'>
  finished_at: string | null
}

/** Pasaporte: libros terminados (sellos) con su fecha. Solo lee la biblioteca propia. */
export async function fetchStamps(userId: string): Promise<Stamp[]> {
  const { data, error } = await supabase
    .from('user_books')
    .select('finished_at, book:books!book_id(id, title, cover_url, page_count)')
    .eq('user_id', userId)
    .eq('status', 'read')
    .order('finished_at', { ascending: false, nullsFirst: false })
  if (error) throw error
  return (data as unknown as Stamp[]).filter((s) => s.book)
}

export async function fetchProgressDays(userId: string): Promise<string[]> {
  const since = new Date(Date.now() - 400 * 86_400_000).toISOString()
  const { data, error } = await supabase.from('progress_logs').select('logged_at').eq('user_id', userId).gte('logged_at', since).limit(5000)
  if (error) throw error
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' })
  return [...new Set((data ?? []).map((r) => fmt.format(new Date(r.logged_at as string))))]
}

const clubDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' })

/** Registros de avance de un mes (hora del club), con el libro de cada uno. */
export async function fetchMonthLogs(userId: string, year: number, month: number): Promise<LogRow[]> {
  // Margen de un día a cada lado: el filtro exacto se hace por fecha local del club.
  const from = new Date(Date.UTC(year, month - 1, 1) - 86_400_000).toISOString()
  const to = new Date(Date.UTC(year, month, 1) + 2 * 86_400_000).toISOString()
  const { data, error } = await supabase
    .from('progress_logs')
    .select('page, logged_at, book:books!book_id(id, title, cover_url)')
    .eq('user_id', userId)
    .gte('logged_at', from)
    .lt('logged_at', to)
    .order('logged_at', { ascending: true })
    .limit(2000)
  if (error) throw error
  const prefix = `${year}-${String(month).padStart(2, '0')}`
  return (data as unknown as Omit<LogRow, 'day'>[])
    .map((r) => ({ ...r, day: clubDay.format(new Date(r.logged_at)) }))
    .filter((r) => r.day.startsWith(prefix))
}

export async function updateChallenge(id: string, c: NewChallenge): Promise<void> {
  const { error } = await supabase.from('challenges').update(c).eq('id', id)
  if (error) throw error
}
