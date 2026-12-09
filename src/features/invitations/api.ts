import { supabase } from '@/integrations/supabase/client'
import { callFunction } from '@/integrations/supabase/functions'
import type { InvitationRow, UserRole } from '@/types'

const COLUMNS = 'id, role, note, invited_by, expires_at, accepted_at, accepted_by, revoked_at, max_uses, uses, created_at'

export async function listInvitations(): Promise<InvitationRow[]> {
  const { data, error } = await supabase.from('invitations').select(COLUMNS).order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as unknown as InvitationRow[]
}

export interface CreateInvitationInput {
  role: Exclude<UserRole, 'admin'>
  expires_in_days: number
  max_uses?: number
  note?: string
}

export interface CreatedInvitation {
  id: string
  /** Token en claro: solo existe en esta respuesta; la base guarda únicamente su hash. */
  token: string
  expires_at: string
}

export async function createInvitation(input: CreateInvitationInput): Promise<CreatedInvitation> {
  return callFunction<CreatedInvitation>('create-invitation', { ...input })
}

/** Revoca una invitación pendiente. La política RLS impide revocar una ya usada. */
export async function revokeInvitation(id: string): Promise<void> {
  const { data, error } = await supabase
    .from('invitations')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', id)
    .is('accepted_at', null)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('Esta invitación ya no se puede revocar.')
}
