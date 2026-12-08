export type UserRole = 'admin' | 'moderator' | 'member'
export type MemberStatus = 'active' | 'disabled'

export interface Profile {
  id: string
  username: string | null
  full_name: string
  bio: string | null
  avatar_path: string | null
  favorite_author: string | null
  favorite_book_title: string | null
  role: UserRole
  status: MemberStatus
  joined_at: string
  onboarded_at: string | null
  created_at: string
  updated_at: string
}

export interface InvitationRow {
  id: string
  role: UserRole
  note: string | null
  invited_by: string | null
  expires_at: string
  accepted_at: string | null
  accepted_by: string | null
  revoked_at: string | null
  created_at: string
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administración',
  moderator: 'Moderación',
  member: 'Integrante',
}
