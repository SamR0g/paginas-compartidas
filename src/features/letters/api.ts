import { supabase } from '@/integrations/supabase/client'
import { DEFAULT_DECOR, type EnvelopeColor, type EnvelopeDesign, type EnvelopePaper, type EnvelopeSeal, type EnvelopeShape, type FireplaceDecor, type LightStyle, type RugColor, type StockingColor, type WallColor } from './options'

const BUCKET = 'letters'

export interface InboxLetter extends EnvelopeDesign {
  id: string
  season_year: number
  open_at: string
  opened: boolean
  created_at: string
  // Lo siguiente llega en null mientras la carta siga sellada.
  sender_id: string | null
  sender_name: string | null
  sender_username: string | null
  signed_as: string | null
  body: string | null
  photo_path: string | null
  audio_path: string | null
  song_title: string | null
  song_artist: string | null
}

export interface SentLetter extends EnvelopeDesign {
  id: string
  season_year: number
  open_at: string
  created_at: string
  photo_path: string | null
  audio_path: string | null
  recipient: { full_name: string; username: string | null } | null
}

export interface ClubMember {
  id: string
  full_name: string
  username: string | null
  avatar_path: string | null
}

export async function fetchInbox(): Promise<InboxLetter[]> {
  const { data, error } = await supabase.rpc('letters_inbox')
  if (error) throw error
  return (data ?? []) as InboxLetter[]
}

export async function fetchSent(userId: string, season: number): Promise<SentLetter[]> {
  const { data, error } = await supabase
    .from('letters')
    .select('id, season_year, open_at, created_at, shape, paper, color, seal, photo_path, audio_path, recipient:profiles!recipient_id(full_name, username)')
    .eq('sender_id', userId)
    .eq('season_year', season)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as unknown as SentLetter[]
}

export async function fetchMembers(): Promise<ClubMember[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, username, avatar_path')
    .eq('status', 'active')
    .not('onboarded_at', 'is', null)
    .order('full_name')
  if (error) throw error
  return data as ClubMember[]
}

/** Decoración de la sala de cada integrante (quien no ha personalizado usa la de siempre). */
export async function fetchFireplaces(): Promise<Record<string, FireplaceDecor>> {
  const { data, error } = await supabase.from('fireplaces').select('user_id, stocking_color, wall_color, rug_color, lights')
  if (error) throw error
  return Object.fromEntries(
    (data ?? []).map((r) => [
      r.user_id as string,
      {
        stocking: (r.stocking_color as StockingColor) ?? DEFAULT_DECOR.stocking,
        wall: (r.wall_color as WallColor) ?? DEFAULT_DECOR.wall,
        rug: (r.rug_color as RugColor) ?? DEFAULT_DECOR.rug,
        lights: (r.lights as LightStyle) ?? DEFAULT_DECOR.lights,
      },
    ]),
  )
}

export async function saveFireplace(userId: string, decor: FireplaceDecor): Promise<void> {
  const { error } = await supabase.from('fireplaces').upsert(
    { user_id: userId, stocking_color: decor.stocking, wall_color: decor.wall, rug_color: decor.rug, lights: decor.lights },
    { onConflict: 'user_id' },
  )
  if (error) throw error
}

export interface NewLetter {
  recipient_id: string
  shape: EnvelopeShape
  paper: EnvelopePaper
  color: EnvelopeColor
  seal: EnvelopeSeal
  signed_as: string
  body: string
  photo?: Blob | null
  audio?: Blob | null
  song_title?: string | null
  song_artist?: string | null
}

const baseType = (blob: Blob) => blob.type.split(';')[0] || 'application/octet-stream'
const extFor = (type: string) =>
  ({ 'image/webp': 'webp', 'image/jpeg': 'jpg', 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'audio/aac': 'aac' })[type] ?? 'bin'

async function upload(userId: string, blob: Blob): Promise<string> {
  const type = baseType(blob)
  const path = `${userId}/${crypto.randomUUID()}.${extFor(type)}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: type, upsert: false })
  if (error) throw error
  return path
}

export async function sendLetter(userId: string, letter: NewLetter): Promise<void> {
  const { photo, audio, ...fields } = letter
  const uploaded: string[] = []
  try {
    const photo_path = photo ? await upload(userId, photo) : null
    if (photo_path) uploaded.push(photo_path)
    const audio_path = audio ? await upload(userId, audio) : null
    if (audio_path) uploaded.push(audio_path)
    const { error } = await supabase.from('letters').insert({
      ...fields,
      sender_id: userId,
      photo_path,
      audio_path,
      song_title: audio_path ? null : fields.song_title?.trim() || null,
      song_artist: audio_path || !fields.song_title?.trim() ? null : fields.song_artist?.trim() || null,
    })
    if (error) throw error
  } catch (err) {
    if (uploaded.length) await supabase.storage.from(BUCKET).remove(uploaded)
    throw err
  }
}

/** Borra los adjuntos primero (la política de Storage consulta la carta) y luego la carta. */
export async function deleteLetter(letter: { id: string; photo_path: string | null; audio_path: string | null }): Promise<void> {
  const files = [letter.photo_path, letter.audio_path].filter((p): p is string => Boolean(p))
  if (files.length) await supabase.storage.from(BUCKET).remove(files)
  const { error } = await supabase.from('letters').delete().eq('id', letter.id)
  if (error) throw error
}

export async function fetchAttachmentUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60)
  if (error || !data) throw error ?? new Error('No se pudo abrir el adjunto')
  return data.signedUrl
}
