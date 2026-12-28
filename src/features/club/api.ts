import { supabase } from '@/integrations/supabase/client'
import { imageExt, imageType } from '@/utils/image'
import type { Announcement, AttendanceStatus, Meeting, Poll } from '@/types'

// ---------------------------------------------------------------- anuncios
const ANNOUNCEMENT_COLUMNS = 'id, title, body, pinned, image_path, created_at'

export async function fetchAnnouncements(limit = 20): Promise<Announcement[]> {
  const { data, error } = await supabase
    .from('announcements')
    .select(ANNOUNCEMENT_COLUMNS)
    .order('pinned', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data as Announcement[]
}

const ANNOUNCEMENT_IMAGES = 'announcement-images'

async function uploadAnnouncementImage(userId: string, image: Blob): Promise<string> {
  const path = `${userId}/${crypto.randomUUID()}.${imageExt(image)}`
  const { error } = await supabase.storage.from(ANNOUNCEMENT_IMAGES).upload(path, image, { contentType: imageType(image), upsert: false })
  if (error) throw error
  return path
}

export async function createAnnouncement(userId: string, a: { title: string; body: string | null; pinned: boolean; image?: Blob | null }): Promise<void> {
  const { image, ...fields } = a
  const image_path = image ? await uploadAnnouncementImage(userId, image) : null
  const { error } = await supabase.from('announcements').insert({ ...fields, image_path, created_by: userId })
  if (error) {
    if (image_path) await supabase.storage.from(ANNOUNCEMENT_IMAGES).remove([image_path])
    throw error
  }
}

export async function deleteAnnouncement(id: string, imagePath?: string | null): Promise<void> {
  const { error } = await supabase.from('announcements').delete().eq('id', id)
  if (error) throw error
  if (imagePath) await supabase.storage.from(ANNOUNCEMENT_IMAGES).remove([imagePath])
}

export async function fetchAnnouncementImageUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(ANNOUNCEMENT_IMAGES).createSignedUrl(path, 60 * 60)
  if (error || !data) throw error ?? new Error('No se pudo firmar la imagen')
  return data.signedUrl
}

// ---------------------------------------------------------------- reuniones
const MEETING_SELECT = 'id, title, description, starts_at, location, book_id, cancelled_at, created_at, book:books!book_id(id, title)'

export async function fetchMeetings(): Promise<Meeting[]> {
  const { data, error } = await supabase.from('meetings').select(MEETING_SELECT).order('starts_at', { ascending: false }).limit(60)
  if (error) throw error
  return data as unknown as Meeting[]
}

export interface Attendee {
  meeting_id: string
  user_id: string
  status: AttendanceStatus
  profile: { full_name: string; username: string | null } | null
}

export async function fetchAttendees(meetingIds: string[]): Promise<Attendee[]> {
  if (meetingIds.length === 0) return []
  const { data, error } = await supabase
    .from('meeting_attendees')
    .select('meeting_id, user_id, status, profile:profiles!user_id(full_name, username)')
    .in('meeting_id', meetingIds)
  if (error) throw error
  return data as unknown as Attendee[]
}

export interface NewMeeting {
  title: string
  description: string | null
  starts_at: string
  location: string | null
  book_id: string | null
}

export async function createMeeting(userId: string, m: NewMeeting): Promise<void> {
  const { error } = await supabase.from('meetings').insert({ ...m, created_by: userId })
  if (error) throw error
}

export async function setMeetingCancelled(id: string, cancelled: boolean): Promise<void> {
  const { error } = await supabase.from('meetings').update({ cancelled_at: cancelled ? new Date().toISOString() : null }).eq('id', id)
  if (error) throw error
}

export async function deleteMeeting(id: string): Promise<void> {
  const { error } = await supabase.from('meetings').delete().eq('id', id)
  if (error) throw error
}

export async function setAttendance(meetingId: string, userId: string, status: AttendanceStatus | null): Promise<void> {
  if (status === null) {
    const { error } = await supabase.from('meeting_attendees').delete().eq('meeting_id', meetingId).eq('user_id', userId)
    if (error) throw error
    return
  }
  const { error } = await supabase
    .from('meeting_attendees')
    .upsert({ meeting_id: meetingId, user_id: userId, status, updated_at: new Date().toISOString() }, { onConflict: 'meeting_id,user_id' })
  if (error) throw error
}

// ---------------------------------------------------------------- votaciones
const POLL_SELECT =
  'id, title, description, starts_at, closes_at, created_at, is_award, options:poll_options(id, poll_id, label, book_id, position, book:books!book_id(id, title, cover_url))'

export async function fetchPolls(): Promise<Poll[]> {
  const { data, error } = await supabase.from('polls').select(POLL_SELECT).order('closes_at', { ascending: false }).limit(40)
  if (error) throw error
  return (data as unknown as Poll[]).map((p) => ({ ...p, options: [...p.options].sort((a, b) => a.position - b.position) }))
}

export interface NewPoll {
  title: string
  description: string | null
  closes_at: string
  is_award?: boolean
  options: { label: string; book_id: string | null }[]
}

export async function createPoll(userId: string, poll: NewPoll): Promise<void> {
  const { data, error } = await supabase
    .from('polls')
    .insert({ title: poll.title, description: poll.description, closes_at: poll.closes_at, is_award: poll.is_award ?? false, created_by: userId })
    .select('id')
    .single()
  if (error) throw error
  const { error: optionsError } = await supabase
    .from('poll_options')
    .insert(poll.options.map((o, position) => ({ poll_id: data.id as string, label: o.label, book_id: o.book_id, position })))
  if (optionsError) {
    await supabase.from('polls').delete().eq('id', data.id as string)
    throw optionsError
  }
}

export async function deletePoll(id: string): Promise<void> {
  const { error } = await supabase.from('polls').delete().eq('id', id)
  if (error) throw error
}

export async function fetchResults(pollId: string): Promise<Record<string, number>> {
  const { data, error } = await supabase.rpc('poll_results', { p_poll_id: pollId })
  if (error) throw error
  return Object.fromEntries((data ?? []).map((r: { option_id: string; votes: number }) => [r.option_id, r.votes]))
}

export async function fetchMyVotes(userId: string): Promise<Record<string, string>> {
  const { data, error } = await supabase.from('poll_votes').select('poll_id, option_id').eq('user_id', userId)
  if (error) throw error
  return Object.fromEntries((data ?? []).map((v) => [v.poll_id as string, v.option_id as string]))
}

/** Un voto por persona: para cambiarlo se retira el anterior y se emite el nuevo (solo con la votación abierta). */
export async function castVote(pollId: string, optionId: string, userId: string, hadVote: boolean): Promise<void> {
  if (hadVote) {
    const { error } = await supabase.from('poll_votes').delete().eq('poll_id', pollId).eq('user_id', userId)
    if (error) throw error
  }
  const { error } = await supabase.from('poll_votes').insert({ poll_id: pollId, user_id: userId, option_id: optionId })
  if (error) throw error
}

export async function fetchReadingNow(): Promise<{ book_id: string; title: string; cover_url: string | null; readers: number }[]> {
  const { data, error } = await supabase.rpc('club_reading_now')
  if (error) throw error
  return (data ?? []) as { book_id: string; title: string; cover_url: string | null; readers: number }[]
}

// --- Fotos de reuniones (bucket privado: URLs firmadas) ---
export interface MeetingPhoto {
  id: string
  meeting_id: string
  uploaded_by: string
  path: string
  caption: string | null
  created_at: string
}

export async function fetchMeetingPhotos(meetingIds: string[]): Promise<MeetingPhoto[]> {
  if (meetingIds.length === 0) return []
  const { data, error } = await supabase
    .from('meeting_photos')
    .select('id, meeting_id, uploaded_by, path, caption, created_at')
    .in('meeting_id', meetingIds)
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as MeetingPhoto[]
}

export async function uploadMeetingPhoto(meetingId: string, userId: string, blob: Blob): Promise<void> {
  const path = `${meetingId}/${crypto.randomUUID()}.${imageExt(blob)}`
  const { error: upErr } = await supabase.storage.from('meeting-photos').upload(path, blob, { contentType: imageType(blob), upsert: false })
  if (upErr) throw upErr
  const { error } = await supabase.from('meeting_photos').insert({ meeting_id: meetingId, uploaded_by: userId, path })
  if (error) {
    await supabase.storage.from('meeting-photos').remove([path])
    throw error
  }
}

export async function deleteMeetingPhoto(photo: MeetingPhoto): Promise<void> {
  const { error } = await supabase.from('meeting_photos').delete().eq('id', photo.id)
  if (error) throw error
  await supabase.storage.from('meeting-photos').remove([photo.path])
}

export async function fetchPhotoUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('meeting-photos').createSignedUrl(path, 60 * 60)
  if (error || !data) throw error ?? new Error('No se pudo firmar la foto')
  return data.signedUrl
}

// --- Lectura a ciegas ---
export interface BlindRead {
  id: string
  hint: string
  reveal_at: string
  revealed: boolean
  book_id: string | null
  title: string | null
  authors: string[] | null
  cover_url: string | null
}

export async function fetchBlindReads(): Promise<BlindRead[]> {
  const { data, error } = await supabase.rpc('blind_reads_list')
  if (error) throw error
  return (data ?? []) as BlindRead[]
}

export async function createBlindRead(userId: string, v: { book_id: string; hint: string; reveal_at: string }): Promise<void> {
  const { error } = await supabase.from('blind_reads').insert({ ...v, created_by: userId })
  if (error) throw error
}

export async function deleteBlindRead(id: string): Promise<void> {
  const { error } = await supabase.from('blind_reads').delete().eq('id', id)
  if (error) throw error
}

// --- Cápsula literaria ---
export interface Capsule {
  id: string
  author_id: string
  author_name: string
  for_club: boolean
  open_at: string
  created_at: string
  opened: boolean
  body: string | null
}

export async function fetchCapsules(): Promise<Capsule[]> {
  const { data, error } = await supabase.rpc('capsules_list')
  if (error) throw error
  return (data ?? []) as Capsule[]
}

export async function createCapsule(userId: string, v: { body: string; open_at: string; for_club: boolean }): Promise<void> {
  const { error } = await supabase.from('capsules').insert({ ...v, author_id: userId })
  if (error) throw error
}

export async function deleteCapsule(id: string): Promise<void> {
  const { error } = await supabase.from('capsules').delete().eq('id', id)
  if (error) throw error
}

export interface RecentPhoto extends MeetingPhoto {
  meeting: { title: string; starts_at: string } | null
  uploader: { full_name: string } | null
}

/** Últimas fotos de todas las reuniones (para la Comunidad). */
export async function fetchRecentPhotos(limit = 60): Promise<RecentPhoto[]> {
  const { data, error } = await supabase
    .from('meeting_photos')
    .select('id, meeting_id, uploaded_by, path, caption, created_at, meeting:meetings!meeting_id(title, starts_at), uploader:profiles!uploaded_by(full_name)')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return (data ?? []) as unknown as RecentPhoto[]
}

// --- Edición (admin y moderadores; la base de datos lo exige con RLS) ---
export async function updateMeeting(id: string, m: NewMeeting): Promise<void> {
  const { error } = await supabase.from('meetings').update(m).eq('id', id)
  if (error) throw error
}

/** `image`: foto nueva que reemplaza a la anterior; `removeImage`: quitar la foto actual sin poner otra. */
export async function updateAnnouncement(
  id: string,
  userId: string,
  a: { title: string; body: string | null; pinned: boolean; image?: Blob | null; removeImage?: boolean },
  oldPath: string | null,
): Promise<void> {
  const { image, removeImage, ...fields } = a
  const patch: Record<string, unknown> = { ...fields }
  let newPath: string | null = null
  if (image) {
    newPath = await uploadAnnouncementImage(userId, image)
    patch.image_path = newPath
  } else if (removeImage) {
    patch.image_path = null
  }
  const { error } = await supabase.from('announcements').update(patch).eq('id', id)
  if (error) {
    if (newPath) await supabase.storage.from(ANNOUNCEMENT_IMAGES).remove([newPath])
    throw error
  }
  if (oldPath && (newPath || removeImage)) await supabase.storage.from(ANNOUNCEMENT_IMAGES).remove([oldPath])
}

export interface PollEdit {
  title: string
  description: string | null
  closes_at: string
  options: { id: string; label: string; book_id: string | null }[]
}

export async function updatePoll(id: string, p: PollEdit): Promise<void> {
  const { data, error } = await supabase
    .from('polls')
    .update({ title: p.title, description: p.description, closes_at: p.closes_at })
    .eq('id', id)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('No se pudo guardar.')
  for (const o of p.options) {
    const { error: optError } = await supabase.from('poll_options').update({ label: o.label, book_id: o.book_id }).eq('id', o.id)
    if (optError) throw optError
  }
}
