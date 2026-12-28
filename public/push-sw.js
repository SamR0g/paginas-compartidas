/* Notificaciones push de Páginas Compartidas. Workbox carga este archivo dentro del service worker. */
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  const title = data.title || 'Páginas Compartidas'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || 'Tienes una notificación nueva',
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-96.png',
      tag: data.tag || undefined,
      renotify: Boolean(data.tag),
      data: { url: data.url || '/notificaciones' },
      lang: 'es-MX',
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/notificaciones', self.location.origin)
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const client of windows) {
        if (new URL(client.url).origin === target.origin) {
          await client.focus()
          if ('navigate' in client) await client.navigate(target.href).catch(() => {})
          return
        }
      }
      await self.clients.openWindow(target.href)
    })(),
  )
})

// Si el navegador renueva la suscripción, la app la vuelve a registrar al abrirse.
self.addEventListener('pushsubscriptionchange', () => {})
