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
  max_uses: number
  uses: number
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
  genre: string | null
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
export type PostCategory = 'general' | 'characters' | 'themes' | 'reflections' | 'questions' | 'quotes'

export const CATEGORY_LABELS: Record<PostCategory, string> = {
  general: 'Conversación general',
  characters: 'Personajes',
  themes: 'Temas principales',
  reflections: 'Reflexiones',
  questions: 'Preguntas para reuniones',
  quotes: 'Frases favoritas',
}

export interface Post {
  id: string
  author_id: string
  book_id: string | null
  kind: PostKind
  body: string
  rating: number | null
  has_spoiler: boolean
  category: PostCategory
  spoiler_page: number | null
  meeting_id: string | null
  image_paths: string[]
  created_at: string
  updated_at: string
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
  image_path: string | null
  created_at: string
  /** Comentario principal al que responde (null si es principal). */
  parent_id: string | null
  author: Pick<Profile, 'id' | 'full_name' | 'username' | 'avatar_path'> | null
  likes: { created_at: string; user: Pick<Profile, 'id' | 'full_name' | 'username' | 'avatar_path'> | null }[]
}

export type NotificationType = 'post' | 'comment' | 'like' | 'progress_shared' | 'badge' | 'challenge' | 'announcement' | 'meeting' | 'poll' | 'letter' | 'reply' | 'comment_like'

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
  meeting: { title: string } | null
  poll: { title: string } | null
  announcement: { title: string } | null
}

export type BadgeKey =
  | 'first_book' | 'five_books' | 'ten_books' | 'twentyfive_books'
  | 'first_post' | 'first_review' | 'critic' | 'talkative' | 'popular'
  | 'streak_3' | 'streak_7' | 'streak_30'
  | 'marathoner' | 'pages_1000'
  | 'voter' | 'challenger' | 'challenge_done' | 'club_spirit' | 'open_reader'
  | 'genre_explorer' | 'genre_devotee' | 'classic_reader'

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

export interface Announcement {
  id: string
  title: string
  body: string | null
  pinned: boolean
  image_path: string | null
  created_at: string
}

export interface Meeting {
  id: string
  title: string
  description: string | null
  starts_at: string
  location: string | null
  book_id: string | null
  cancelled_at: string | null
  created_at: string
  book: { id: string; title: string } | null
}

export type AttendanceStatus = 'going' | 'not_going'

export interface PollOption {
  id: string
  poll_id: string
  label: string
  book_id: string | null
  position: number
  book: { id: string; title: string; cover_url: string | null } | null
}

export interface Poll {
  id: string
  title: string
  description: string | null
  starts_at: string
  closes_at: string
  created_at: string
  is_award: boolean
  options: PollOption[]
}
