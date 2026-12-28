// Envía una notificación push a todos los dispositivos de quien recibe un aviso.
//  - Lo llama el trigger notifications_push (pg_net) con el encabezado x-push-secret.
//  - O una persona con sesión, con { test: true }, para probar en sus dispositivos.
// Las llaves VAPID y el secreto viven en Supabase Vault (ver la migración push_notifications).
import webpush from 'npm:web-push@3.6.7'
import { fail, json, preflightOrMethodGuard, readJson } from '../_shared/http.ts'
import { adminClient } from '../_shared/supabase.ts'

const APP_URL = (Deno.env.get('APP_URL') ?? 'https://paginas-compartidas.vercel.app').replace(/\/$/, '')
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const BADGES: Record<string, string> = {
  first_book: 'Primera página', five_books: 'Lector constante', ten_books: 'Coleccionista', twentyfive_books: 'Biblioteca viva',
  marathoner: 'Maratonista', first_post: 'Hola, club', first_review: 'Primera reseña', critic: 'Crítico literario',
  talkative: 'Conversador', popular: 'Voz del club', open_reader: 'Lector abierto', voter: 'Voz y voto', challenger: 'Retador',
  challenge_done: 'Meta cumplida', genre_explorer: 'Explorador de géneros', genre_devotee: 'Devoto del género',
  classic_reader: 'Lector de clásicos', club_spirit: 'Espíritu del club',
}

type Row = {
  id: string; user_id: string; type: string; book_id: string | null; badge_key: string | null
  actor: { full_name: string } | null; book: { title: string } | null; challenge: { title: string } | null
  meeting: { title: string } | null; poll: { title: string } | null; announcement: { title: string } | null
}

/** Mismo texto que la app (src/features/notifications/describe.ts). */
function describe(n: Row): { title: string; body: string; url: string } {
  const who = n.actor?.full_name ?? 'Alguien'
  const t = (title: string, body: string, url: string) => ({ title, body, url })
  switch (n.type) {
    case 'post': return t('Nueva publicación', n.book ? `${who} publicó sobre «${n.book.title}»` : `${who} publicó en la comunidad`, n.book_id ? `/libros/${n.book_id}` : '/comunidad')
    case 'comment': return t('Nuevo comentario', `${who} comentó tu publicación`, '/comunidad')
    case 'reply': return t('Nueva respuesta 💬', `${who} respondió a tu comentario`, '/comunidad')
    case 'comment_like': return t('Me gusta ❤️', `A ${who} le gustó tu comentario`, '/comunidad')
    case 'like': return t('Me gusta ❤️', `A ${who} le gustó tu publicación`, '/comunidad')
    case 'progress_shared': return t('Avance de lectura', `${who} compartió su avance${n.book ? ` en «${n.book.title}»` : ''}`, n.book_id ? `/libros/${n.book_id}` : '/libros')
    case 'badge': return t('¡Nueva insignia! 🏅', n.badge_key && BADGES[n.badge_key] ? `Ganaste la insignia «${BADGES[n.badge_key]}»` : 'Ganaste una insignia', '/pasaporte')
    case 'announcement': return t('Anuncio del club 📣', n.announcement ? n.announcement.title : 'Hay un nuevo anuncio', '/')
    case 'meeting': return t('Nueva reunión 📅', n.meeting ? n.meeting.title : 'Hay una nueva reunión', '/reuniones')
    case 'poll': return t('Nueva votación 🗳️', n.poll ? n.poll.title : 'Hay una nueva votación', '/votaciones')
    case 'letter': return t('Tienes una carta 🎄', 'Alguien te dejó una carta en tu chimenea', '/chimenea')
    case 'challenge': return t('Nuevo reto 🎯', n.challenge ? n.challenge.title : 'Hay un nuevo reto', '/retos')
    default: return t('Páginas Compartidas', 'Tienes una notificación nueva', '/notificaciones')
  }
}

Deno.serve(async (req) => {
  const early = preflightOrMethodGuard(req)
  if (early) return early

  try {
    const admin = adminClient()
    const { data: cfgRows, error: cfgError } = await admin.rpc('push_config')
    const cfg = Array.isArray(cfgRows) ? cfgRows[0] : cfgRows
    if (cfgError || !cfg?.vapid_public || !cfg?.vapid_private || !cfg?.hook_secret) return fail(req, 500, 'push_not_configured')
    webpush.setVapidDetails('mailto:hola@paginascompartidas.app', cfg.vapid_public, cfg.vapid_private)

    const body = await readJson(req)
    if (!body) return fail(req, 400, 'invalid_body')

    let userId: string
    let message: { title: string; body: string; url: string; tag?: string }

    if (req.headers.get('x-push-secret') === cfg.hook_secret) {
      const id = body.notification_id
      if (typeof id !== 'string' || !UUID.test(id)) return fail(req, 400, 'invalid_notification')
      const { data, error } = await admin
        .from('notifications')
        .select('id, user_id, type, book_id, badge_key, actor:profiles!actor_id(full_name), book:books!book_id(title), challenge:challenges!challenge_id(title), meeting:meetings!meeting_id(title), poll:polls!poll_id(title), announcement:announcements!announcement_id(title)')
        .eq('id', id)
        .maybeSingle()
      if (error) return fail(req, 500, 'internal_error')
      if (!data) return json(req, { sent: 0 })
      const row = data as unknown as Row
      userId = row.user_id
      message = { ...describe(row), tag: row.id }
    } else if (body.test === true) {
      // Prueba: solo a los dispositivos de quien la pide.
      const header = req.headers.get('authorization') ?? ''
      const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : ''
      const { data: u } = token ? await admin.auth.getUser(token) : { data: { user: null } }
      if (!u?.user) return fail(req, 401, 'unauthorized')
      userId = u.user.id
      message = { title: 'Páginas Compartidas 📚', body: '¡Listo! Así te llegarán los avisos del club.', url: '/notificaciones', tag: 'prueba' }
    } else {
      return fail(req, 401, 'unauthorized')
    }

    const { data: profile } = await admin.from('profiles').select('status').eq('id', userId).maybeSingle()
    if (!profile || profile.status !== 'active') return json(req, { sent: 0 })

    const { data: subs } = await admin.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('user_id', userId)
    const payload = JSON.stringify({ ...message, url: `${APP_URL}${message.url}` })
    let sent = 0
    await Promise.all(
      (subs ?? []).map(async (s) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24, urgency: 'normal' })
          sent++
          await admin.from('push_subscriptions').update({ last_used_at: new Date().toISOString() }).eq('id', s.id)
        } catch (err) {
          const code = (err as { statusCode?: number }).statusCode
          // El dispositivo canceló la suscripción o ya no existe: se borra.
          if (code === 404 || code === 410) await admin.from('push_subscriptions').delete().eq('id', s.id)
          else console.error('push falló', code, (err as Error).message)
        }
      }),
    )
    return json(req, { sent })
  } catch (err) {
    console.error(err)
    return fail(req, 500, 'internal_error')
  }
})
