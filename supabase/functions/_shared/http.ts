// Helpers HTTP compartidos por las Edge Functions.

/**
 * La autenticación se verifica dentro de cada función (no con verify_jwt del gateway)
 * porque las claves nuevas (sb_publishable_ / sb_secret_) no son JWT.
 * Los tokens viajan en el encabezado Authorization, no en cookies, por lo que un
 * origen comodín no abre un riesgo de CSRF; aun así se restringe si se define APP_URL.
 */
export function corsHeaders(req: Request): Record<string, string> {
  const allowed = Deno.env.get('APP_URL')
  const origin = req.headers.get('origin') ?? ''
  const allowOrigin = allowed && origin === allowed.replace(/\/$/, '') ? origin : allowed ? allowed : '*'
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

export function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
  })
}

export function fail(req: Request, status: number, error: string, message?: string): Response {
  return json(req, { error, message }, status)
}

/** Responde al preflight y rechaza métodos distintos de POST. Devuelve null si debe continuar. */
export function preflightOrMethodGuard(req: Request): Response | null {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(req) })
  if (req.method !== 'POST') return fail(req, 405, 'method_not_allowed')
  return null
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json()
    return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null
  } catch {
    return null
  }
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const MIN_PASSWORD_LENGTH = 10
// bcrypt ignora todo lo que pase de 72 bytes; se rechaza para no aparentar más seguridad.
export const MAX_PASSWORD_LENGTH = 72
