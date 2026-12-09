import { supabase } from '@/integrations/supabase/client'
import { callFunction } from '@/integrations/supabase/functions'
import type { MemberStatus, Profile, UserRole } from '@/types'

export async function listMembers(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, username, full_name, bio, avatar_path, favorite_author, favorite_book_title, role, status, joined_at, onboarded_at, created_at, updated_at',
    )
    .order('joined_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as unknown as Profile[]
}

export async function setMemberRole(memberId: string, role: UserRole): Promise<void> {
  await callFunction('manage-member', { action: 'set_role', member_id: memberId, role })
}

export async function setMemberStatus(memberId: string, status: MemberStatus): Promise<void> {
  await callFunction('manage-member', { action: 'set_status', member_id: memberId, status })
}

export async function deleteMember(memberId: string): Promise<void> {
  await callFunction('manage-member', { action: 'delete', member_id: memberId })
}

/** Devuelve el token de recuperación; el enlace se arma en el cliente y se comparte a mano. */
export async function createRecoveryToken(memberId: string): Promise<string> {
  const { token_hash } = await callFunction<{ token_hash: string }>('manage-member', {
    action: 'recovery_link',
    member_id: memberId,
  })
  return token_hash
}
