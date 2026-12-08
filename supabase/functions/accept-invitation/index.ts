// Acepta una invitación: crea la cuenta y su perfil. Es la ÚNICA vía para crear usuarios
// (el registro público está desactivado).
//
// Atomicidad: la invitación se "reclama" con un único UPDATE condicionado
// (vigente, sin usar, sin revocar). Si dos personas abren el mismo enlace a la vez,
// solo una obtiene la fila. Si algo falla después, el reclamo se libera.
import {
  EMAIL_PATTERN,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  fail,
  json,
  preflightOrMethodGuard,
  readJson,
} from '../_shared/http.ts'
import { hashInvitationToken, isWellFormedToken } from '../_shared/invitation-token.ts'
import { adminClient } from '../_shared/supabase.ts'

Deno.serve(async (req) => {
  const early = preflightOrMethodGuard(req)
  if (early) return early

  try {
    const body = await readJson(req)
    if (!body) return fail(req, 400, 'invalid_body')

    const { token } = body
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''
    const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : ''

    if (!isWellFormedToken(token)) return fail(req, 400, 'invitation_invalid', 'Esta invitación no es válida.')
    if (!EMAIL_PATTERN.test(email) || email.length > 254) return fail(req, 400, 'invalid_email', 'Escribe un correo válido.')
    if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
      return fail(req, 400, 'weak_password', `La contraseña debe tener entre ${MIN_PASSWORD_LENGTH} y ${MAX_PASSWORD_LENGTH} caracteres.`)
    }
    if (fullName.length < 1 || fullName.length > 80) return fail(req, 400, 'invalid_name', 'Escribe tu nombre (hasta 80 caracteres).')

    const admin = adminClient()

    // 1. Reclamar la invitación de forma atómica.
    const { data: claimed, error: claimError } = await admin
      .from('invitations')
      .update({ accepted_at: new Date().toISOString() })
      .eq('token_hash', await hashInvitationToken(token))
      .is('accepted_at', null)
      .is('revoked_at', null)
      .gt('expires_at', new Date().toISOString())
      .select('id, role')
      .maybeSingle()

    if (claimError) return fail(req, 500, 'internal_error')
    if (!claimed) return fail(req, 400, 'invitation_invalid', 'Esta invitación ya no es válida. Pide una nueva.')

    const release = () => admin.from('invitations').update({ accepted_at: null, accepted_by: null }).eq('id', claimed.id)

    // 2. Crear el usuario (correo confirmado: no se envía ningún correo).
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })

    if (createError || !created.user) {
      await release()
      if (createError?.code === 'email_exists') {
        return fail(req, 409, 'email_taken', 'Ese correo ya tiene una cuenta. Inicia sesión.')
      }
      if (createError?.code === 'weak_password') {
        return fail(req, 400, 'weak_password', 'Elige una contraseña más segura.')
      }
      console.error('accept-invitation createUser', createError)
      return fail(req, 400, 'create_user_failed', 'No se pudo crear la cuenta.')
    }

    // 3. Crear el perfil con el rol que fijó la invitación.
    const { error: profileError } = await admin
      .from('profiles')
      .insert({ id: created.user.id, full_name: fullName, role: claimed.role })

    if (profileError) {
      console.error('accept-invitation profile', profileError)
      await admin.auth.admin.deleteUser(created.user.id)
      await release()
      return fail(req, 500, 'internal_error', 'No se pudo crear tu perfil. Intenta de nuevo.')
    }

    // 4. Registrar quién la usó.
    await admin.from('invitations').update({ accepted_by: created.user.id }).eq('id', claimed.id)

    return json(req, { ok: true })
  } catch (err) {
    console.error('accept-invitation', err)
    return fail(req, 500, 'internal_error')
  }
})
