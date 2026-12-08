import { supabase } from '@/integrations/supabase/client'
import { callFunction } from '@/integrations/supabase/functions'

export async function signInWithPassword(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    // Mensaje único: no se revela si el correo existe.
    if (error.status === 0 || error.name === 'AuthRetryableFetchError') {
      throw new Error('No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.')
    }
    throw new Error('Correo o contraseña incorrectos.')
  }
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut()
}

/** ¿Sigue vigente este enlace de invitación? No lo consume. */
export async function checkInvitation(token: string): Promise<{ valid: boolean; role?: string }> {
  return callFunction('check-invitation', { token })
}

export interface AcceptInvitationInput {
  token: string
  email: string
  password: string
  full_name: string
}

export async function acceptInvitation(input: AcceptInvitationInput): Promise<void> {
  await callFunction<{ ok: true }>('accept-invitation', { ...input })
}

/** Canjea el token de recuperación que generó la administración y abre una sesión temporal. */
export async function verifyRecoveryToken(tokenHash: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' })
  if (error) throw new Error('Este enlace de recuperación ya no es válido. Pide uno nuevo.')
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    if (error.code === 'same_password') throw new Error('Elige una contraseña distinta a la actual.')
    if (error.code === 'weak_password') throw new Error('Elige una contraseña más segura.')
    throw new Error('No se pudo cambiar la contraseña. Intenta de nuevo.')
  }
}
