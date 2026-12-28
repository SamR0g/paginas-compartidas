import { supabase } from '@/integrations/supabase/client'
import { imageExt, imageType } from '@/utils/image'
import type { Profile } from '@/types'
import type { ProfileFormValues } from './schema'

const COLUMNS =
  'id, username, full_name, bio, avatar_path, favorite_author, favorite_book_title, role, status, joined_at, onboarded_at, created_at, updated_at'

export async function fetchProfile(id: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select(COLUMNS).eq('id', id).maybeSingle()
  if (error) throw error
  return data as unknown as Profile | null
}

export async function fetchProfileByUsername(username: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select(COLUMNS).eq('username', username).maybeSingle()
  if (error) throw error
  return data as unknown as Profile | null
}

export class UsernameTakenError extends Error {
  constructor() {
    super('Ese nombre de usuario ya está en uso.')
  }
}

/** Guarda los campos editables. `finishOnboarding` marca el perfil como completado. */
export async function updateProfile(
  id: string,
  values: ProfileFormValues,
  options: { finishOnboarding?: boolean } = {},
): Promise<Profile> {
  const patch: Record<string, unknown> = {
    username: values.username,
    full_name: values.full_name,
    bio: values.bio || null,
    favorite_author: values.favorite_author || null,
    favorite_book_title: values.favorite_book_title || null,
  }
  if (options.finishOnboarding) patch.onboarded_at = new Date().toISOString()

  const { data, error } = await supabase.from('profiles').update(patch).eq('id', id).select(COLUMNS).single()
  if (error) {
    if (error.code === '23505') throw new UsernameTakenError()
    throw error
  }
  return data as unknown as Profile
}

/** Sube un avatar ya comprimido a la carpeta del usuario y lo registra en el perfil. */
export async function replaceAvatar(userId: string, blob: Blob, previousPath: string | null): Promise<string> {
  // Nombre nuevo en cada subida: evita servir una versión vieja desde cachés.
  const path = `${userId}/avatar-${Date.now()}.${imageExt(blob)}`
  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(path, blob, { contentType: imageType(blob), upsert: false })
  if (uploadError) throw uploadError

  const { error: updateError } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId)
  if (updateError) {
    await supabase.storage.from('avatars').remove([path])
    throw updateError
  }

  if (previousPath) await supabase.storage.from('avatars').remove([previousPath])
  return path
}

/** URL firmada y temporal: el bucket es privado. */
export async function fetchAvatarUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('avatars').createSignedUrl(path, 60 * 60)
  if (error || !data) throw error ?? new Error('No se pudo firmar la URL del avatar')
  return data.signedUrl
}
