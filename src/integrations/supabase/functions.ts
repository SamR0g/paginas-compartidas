import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './client'

/** Error de una Edge Function con un código estable y un mensaje legible. */
export class ApiError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

const FALLBACK_MESSAGES: Record<string, string> = {
  unauthorized: 'Tu sesión expiró. Vuelve a iniciar sesión.',
  forbidden: 'No tienes permiso para hacer esto.',
  invitation_invalid: 'Esta invitación ya no es válida. Pide una nueva.',
  email_taken: 'Ese correo ya tiene una cuenta. Inicia sesión.',
  weak_password: 'Elige una contraseña más segura.',
  network: 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.',
}

/** Llama a una Edge Function y traduce sus errores a ApiError. */
export async function callFunction<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body })

  if (!error) return data as T

  if (error instanceof FunctionsHttpError) {
    let code = 'internal_error'
    let message = ''
    try {
      const payload = (await error.context.json()) as { error?: string; message?: string }
      code = payload.error ?? code
      message = payload.message ?? ''
    } catch {
      // cuerpo no JSON: se usa el mensaje genérico
    }
    throw new ApiError(code, message || FALLBACK_MESSAGES[code] || 'Algo salió mal. Intenta de nuevo.')
  }
  throw new ApiError('network', FALLBACK_MESSAGES.network ?? 'Sin conexión.')
}
