// Administración de integrantes (solo administrador):
//   set_role       → cambia el rol
//   set_status     → activa o desactiva una cuenta (también la bloquea en Auth)
//   delete         → elimina la cuenta y todo lo que creó (en cascada); irreversible
//   recovery_link  → genera un enlace de recuperación de contraseña SIN enviar correo
//
// Una persona administradora no puede modificarse a sí misma, así que siempre queda
// al menos un administrador activo (quien está ejecutando la acción).
import { fail, json, preflightOrMethodGuard, readJson } from '../_shared/http.ts'
import { adminClient, requireAdmin } from '../_shared/supabase.ts'

const ROLES = ['admin', 'moderator', 'member']
const STATUSES = ['active', 'disabled']
const BAN_FOREVER = '876000h' // ~100 años
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

Deno.serve(async (req) => {
  const early = preflightOrMethodGuard(req)
  if (early) return early

  try {
    const admin = adminClient()
    const caller = await requireAdmin(req, admin)
    if (caller instanceof Response) return caller

    const body = await readJson(req)
    if (!body) return fail(req, 400, 'invalid_body')

    const action = body.action
    const memberId = body.member_id
    if (typeof memberId !== 'string' || !UUID.test(memberId)) return fail(req, 400, 'invalid_member')

    const { data: target, error: targetError } = await admin
      .from('profiles')
      .select('id, status')
      .eq('id', memberId)
      .maybeSingle()
    if (targetError) return fail(req, 500, 'internal_error')
    if (!target) return fail(req, 404, 'member_not_found', 'No se encontró a ese integrante.')

    if (action === 'set_role' || action === 'set_status' || action === 'delete') {
      if (memberId === caller.id) {
        return fail(req, 400, 'cannot_modify_self', 'No puedes cambiar tu propio rol ni tu estado, ni eliminarte.')
      }
    }

    if (action === 'set_role') {
      const role = body.role
      if (typeof role !== 'string' || !ROLES.includes(role)) return fail(req, 400, 'invalid_role')
      const { error } = await admin.from('profiles').update({ role }).eq('id', memberId)
      if (error) return fail(req, 500, 'internal_error')
      return json(req, { ok: true })
    }

    if (action === 'set_status') {
      const status = body.status
      if (typeof status !== 'string' || !STATUSES.includes(status)) return fail(req, 400, 'invalid_status')

      if (status === 'disabled') {
        // Primero se corta el acceso a los datos (RLS) y después se bloquea el inicio de sesión.
        const { error } = await admin.from('profiles').update({ status }).eq('id', memberId)
        if (error) return fail(req, 500, 'internal_error')
        const { error: banError } = await admin.auth.admin.updateUserById(memberId, { ban_duration: BAN_FOREVER })
        if (banError) {
          console.error('manage-member ban', banError)
          return fail(req, 500, 'ban_failed', 'La cuenta quedó sin acceso a los datos, pero no se pudo bloquear el inicio de sesión.')
        }
      } else {
        const { error: banError } = await admin.auth.admin.updateUserById(memberId, { ban_duration: 'none' })
        if (banError) return fail(req, 500, 'internal_error')
        const { error } = await admin.from('profiles').update({ status }).eq('id', memberId)
        if (error) return fail(req, 500, 'internal_error')
      }
      return json(req, { ok: true })
    }

    if (action === 'delete') {
      // Se borra el usuario de Auth; el perfil y su contenido caen en cascada (libros agregados quedan sin autor).
      const { error } = await admin.auth.admin.deleteUser(memberId)
      if (error) {
        console.error('manage-member delete', error)
        return fail(req, 500, 'internal_error', 'No se pudo eliminar la cuenta.')
      }
      return json(req, { ok: true })
    }

    if (action === 'recovery_link') {
      if (target.status !== 'active') {
        return fail(req, 400, 'member_disabled', 'Esta cuenta está desactivada. Actívala primero.')
      }
      const { data: userData, error: userError } = await admin.auth.admin.getUserById(memberId)
      const email = userData?.user?.email
      if (userError || !email) return fail(req, 500, 'internal_error')

      // generateLink NO envía correo: solo devuelve el token para armar el enlace.
      const { data, error } = await admin.auth.admin.generateLink({ type: 'recovery', email })
      const tokenHash = data?.properties?.hashed_token
      if (error || !tokenHash) return fail(req, 500, 'internal_error', 'No se pudo generar el enlace.')
      return json(req, { token_hash: tokenHash })
    }

    return fail(req, 400, 'invalid_action')
  } catch (err) {
    console.error('manage-member', err)
    return fail(req, 500, 'internal_error')
  }
})
