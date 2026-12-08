// Comprueba si un enlace de invitación sigue vigente. NO lo consume: abrir el enlace
// (por ejemplo, una vista previa de WhatsApp) no debe quemar la invitación.
import { fail, json, preflightOrMethodGuard, readJson } from '../_shared/http.ts'
import { hashInvitationToken, isWellFormedToken } from '../_shared/invitation-token.ts'
import { adminClient } from '../_shared/supabase.ts'

Deno.serve(async (req) => {
  const early = preflightOrMethodGuard(req)
  if (early) return early

  try {
    const body = await readJson(req)
    if (!body || !isWellFormedToken(body.token)) return json(req, { valid: false })

    const { data, error } = await adminClient()
      .from('invitations')
      .select('role')
      .eq('token_hash', await hashInvitationToken(body.token))
      .is('accepted_at', null)
      .is('revoked_at', null)
      .gt('expires_at', new Date().toISOString())
      .maybeSingle()

    if (error) return fail(req, 500, 'internal_error')
    // No se distingue entre caducada, usada, revocada o inexistente: no hay nada que enumerar.
    return json(req, data ? { valid: true, role: data.role } : { valid: false })
  } catch (err) {
    console.error('check-invitation', err)
    return fail(req, 500, 'internal_error')
  }
})
