import { supabase } from '@/integrations/supabase/client'
import type { AppNotification } from '@/types'

const SELECT =
  'id, type, post_id, book_id, challenge_id, badge_key, created_at, read_at, ' +
  'actor:profiles!actor_id(full_name, username), book:books!book_id(title), challenge:challenges!challenge_id(title), meeting:meetings!meeting_id(title), poll:polls!poll_id(title), announcement:announcements!announcement_id(title)'

export async function fetchNotifications(): Promise<AppNotification[]> {
  const { data, error } = await supabase.from('notifications').select(SELECT).order('created_at', { ascending: false }).limit(60)
  if (error) throw error
  return data as unknown as AppNotification[]
}

export async function fetchUnreadCount(): Promise<number> {
  const { count, error } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null)
  if (error) throw error
  return count ?? 0
}

export async function markRead(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  const { error } = await supabase.from('notifications').update({ read_at: new Date().toISOString() }).in('id', ids).is('read_at', null)
  if (error) throw error
}

export async function deleteAllNotifications(userId: string): Promise<void> {
  const { error } = await supabase.from('notifications').delete().eq('user_id', userId)
  if (error) throw error
}
