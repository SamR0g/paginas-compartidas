/**
 * Utilidades de tokens de invitación.
 *
 * Solo usa Web Crypto (disponible en Deno, navegadores y Node 20+), así que las
 * mismas funciones se ejecutan en las Edge Functions y en las pruebas de Vitest.
 *
 * Diseño: el token en claro (256 bits aleatorios) solo existe en el enlace que ve
 * el administrador. En la base de datos se guarda únicamente su hash SHA-256, de
 * modo que una filtración de la tabla no permite reconstruir enlaces válidos.
 */

const TOKEN_BYTES = 32
// 32 bytes en base64url sin relleno = 43 caracteres.
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Genera un token aleatorio criptográficamente seguro. */
export function generateInvitationToken(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)))
}

/** Indica si una cadena tiene la forma de un token válido (evita consultas inútiles). */
export function isWellFormedToken(value: unknown): value is string {
  return typeof value === 'string' && TOKEN_PATTERN.test(value)
}

/** Hash SHA-256 en hexadecimal; es lo que se guarda y se compara en la base de datos. */
export async function hashInvitationToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}
