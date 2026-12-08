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

export type PostKind = 'post' | 'review'

export interface Post {
  id: string
  author_id: string
  book_id: string | null
  kind: PostKind
  body: string
  rating: number | null
  has_spoiler: boolean
  created_at: string
  author: Pick<Profile, 'id' | 'full_name' | 'username' | 'avatar_path'> | null
  book: Pick<Book, 'id' | 'title' | 'cover_url'> | null
  like_count: number
  comment_count: number
  liked_by_me: boolean
}

export interface PostComment {
  id: string
  post_id: string
  author_id: string
  body: string
  created_at: string
  author: Pick<Profile, 'id' | 'full_name' | 'username' | 'avatar_path'> | null
}

export type NotificationType = 'post' | 'comment' | 'like' | 'progress_shared' | 'badge' | 'challenge'

export interface AppNotification {
  id: string
  type: NotificationType
  post_id: string | null
  book_id: string | null
  challenge_id: string | null
  badge_key: string | null
  created_at: string
  read_at: string | null
  actor: { full_name: string; username: string | null } | null
  book: { title: string } | null
  challenge: { title: string } | null
}

export type BadgeKey = 'first_book' | 'five_books' | 'ten_books' | 'first_review' | 'talkative' | 'streak_7'

export interface Challenge {
  id: string
  title: string
  description: string | null
  goal_books: number
  starts_on: string
  ends_on: string
  created_by: string | null
  created_at: string
}
