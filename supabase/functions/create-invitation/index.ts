// Crea una invitación (solo administrador). Devuelve el token en claro UNA sola vez;
// en la base de datos solo queda su hash.
import { fail, json, preflightOrMethodGuard, readJson } from '../_shared/http.ts'
import { generateInvitationToken, hashInvitationToken } from '../_shared/invitation-token.ts'
import { adminClient, requireAdmin } from '../_shared/supabase.ts'

const ALLOWED_ROLES = ['member', 'moderator', 'admin']
const MIN_DAYS = 1
const MAX_DAYS = 60
const MAX_USES = 200

Deno.serve(async (req) => {
  const early = preflightOrMethodGuard(req)
  if (early) return early

  try {
    const admin = adminClient()
    const caller = await requireAdmin(req, admin)
    if (caller instanceof Response) return caller

    const body = await readJson(req)
    if (!body) return fail(req, 400, 'invalid_body')

    const role = typeof body.role === 'string' ? body.role : 'member'
    const days = Number(body.expires_in_days ?? 7)
    const maxUses = Number(body.max_uses ?? 1)
    const note = typeof body.note === 'string' ? body.note.trim() : ''

    if (!ALLOWED_ROLES.includes(role)) return fail(req, 400, 'invalid_role')
    if (!Number.isInteger(days) || days < MIN_DAYS || days > MAX_DAYS) {
      return fail(req, 400, 'invalid_expiration', `La caducidad debe estar entre ${MIN_DAYS} y ${MAX_DAYS} días.`)
    }
    if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > MAX_USES) {
      return fail(req, 400, 'invalid_max_uses', `Los usos deben estar entre 1 y ${MAX_USES}.`)
    }
    if (note.length > 120) return fail(req, 400, 'invalid_note', 'La nota admite hasta 120 caracteres.')

    const token = generateInvitationToken()
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()

    const { data, error } = await admin
      .from('invitations')
      .insert({
        token_hash: await hashInvitationToken(token),
        role,
        max_uses: maxUses,
        note: note || null,
        invited_by: caller.id,
        expires_at: expiresAt,
      })
      .select('id')
      .single()

    if (error || !data) return fail(req, 500, 'internal_error', 'No se pudo crear la invitación.')

    return json(req, { id: data.id, token, expires_at: expiresAt })
  } catch (err) {
    console.error('create-invitation', err)
    return fail(req, 500, 'internal_error')
  }
})
