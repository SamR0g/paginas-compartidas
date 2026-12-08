import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { fail } from './http.ts'

/**
 * Clave secreta del proyecto. Supabase inyecta SUPABASE_SECRET_KEYS (JSON con la clave
 * "default"); si el proyecto aún usa las claves antiguas, se recurre a service_role.
 * Esta clave nunca sale del servidor ni se envía al navegador.
 */
function secretKey(): string {
  const raw = Deno.env.get('SUPABASE_SECRET_KEYS')
  if (raw) {
    try {
      const keys = JSON.parse(raw) as Record<string, string>
      if (keys.default) return keys.default
    } catch {
      // cae al respaldo
    }
  }
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy
  throw new Error('No hay clave secreta de Supabase disponible en el entorno de la función')
}

export function adminClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL')
  if (!url) throw new Error('Falta SUPABASE_URL en el entorno de la función')
  return createClient(url, secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export interface Caller {
  id: string
}

/**
 * Verifica que quien llama tenga sesión válida y sea administrador ACTIVO.
 * Devuelve el usuario, o una Response lista para regresar si no cumple.
 */
export async function requireAdmin(req: Request, admin: SupabaseClient): Promise<Caller | Response> {
  const header = req.headers.get('authorization') ?? ''
  const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : ''
  if (!token) return fail(req, 401, 'unauthorized', 'Inicia sesión para continuar.')

  const { data: userData, error: userError } = await admin.auth.getUser(token)
  if (userError || !userData.user) return fail(req, 401, 'unauthorized', 'Tu sesión no es válida.')

  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('id, role, status')
    .eq('id', userData.user.id)
    .maybeSingle()

  if (profileError) return fail(req, 500, 'internal_error')
  if (!profile || profile.status !== 'active' || profile.role !== 'admin') {
    return fail(req, 403, 'forbidden', 'Solo la administración puede hacer esto.')
  }
  return { id: profile.id as string }
}
