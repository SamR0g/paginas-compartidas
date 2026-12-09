import { supabase } from '@/integrations/supabase/client'

export interface StatBook {
  book_id: string
  title: string
  authors: string[]
  cover_url: string | null
  readers: number
  avg_rating: number | null
  ratings?: number
}

export interface ClubStats {
  year: number
  members: number
  books_finished: number
  distinct_books: number
  readers: number
  pages: number
  avg_rating: number | null
  top_books: StatBook[]
  best_rated: StatBook[]
  longest_book: { book_id: string; title: string; authors: string[]; cover_url: string | null; page_count: number } | null
  genres: { name: string; count: number }[]
  authors: { name: string; count: number }[]
  monthly: { month: number; books: number; pages: number }[]
  top_members: { id: string; full_name: string; username: string | null; avatar_path: string | null; points: number }[]
  posts: number
  reviews: number
  comments: number
  meetings: { id: string; title: string; starts_at: string; going: number }[]
  challenges: { id: string; title: string; goal_books: number; starts_on: string; ends_on: string; participants: number }[]
}

/** Estadísticas agregadas del club (nunca revelan qué leyó cada persona). */
export async function fetchClubStats(year: number): Promise<ClubStats | null> {
  const { data, error } = await supabase.rpc('club_stats', { p_year: year })
  if (error) throw error
  return (data as ClubStats | null) ?? null
}
