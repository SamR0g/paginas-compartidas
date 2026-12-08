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

export type ReadingStatus = 'want_to_read' | 'reading' | 'read' | 'abandoned'

export const STATUS_LABELS: Record<ReadingStatus, string> = {
  want_to_read: 'Quiero leer',
  reading: 'Leyendo',
  read: 'Leído',
  abandoned: 'Abandonado',
}

export interface Book {
  id: string
  title: string
  authors: string[]
  description: string | null
  cover_url: string | null
  page_count: number | null
  published_year: number | null
  language: string | null
  isbn: string | null
  google_books_id: string | null
  added_by: string | null
  created_at: string
}

export interface UserBook {
  user_id: string
  book_id: string
  status: ReadingStatus
  rating: number | null
  started_at: string | null
  finished_at: string | null
  current_page: number | null
  share_progress: boolean
  created_at: string
}
