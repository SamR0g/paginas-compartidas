/**
 * Actualizaciones sin pantallas de error.
 *
 * Cada publicación en Vercel cambia los nombres de los archivos JS. Una pestaña abierta con la
 * versión anterior pedía archivos que ya no existen ("Failed to fetch dynamically imported module").
 * Ahora:
 *  1. El service worker nuevo espera (registerType: 'prompt') y la versión vieja sigue sirviendo sus
 *     propios archivos desde la caché, así que nada se rompe mientras tanto.
 *  2. La app se actualiza sola en un momento seguro: al cambiar de página, al volver a la app o
 *     cuando está en segundo plano (así no se pierde lo que alguien esté escribiendo).
 *  3. Busca versiones nuevas cada minuto y al volver a la pestaña.
 *  4. Si aun así falta un archivo, recarga una vez en lugar de mostrar el error.
 */
import { registerSW } from 'virtual:pwa-register'

const RELOAD_KEY = 'pc-chunk-reload'

/** ¿El error es por un archivo de una versión anterior que ya no existe? */
export function isChunkLoadError(error: unknown): boolean {
  const msg = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? '')
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk|Unable to preload CSS|Failed to load module script/i.test(msg)
}

/** Recarga la página, pero no más de una vez cada 15 s (evita ciclos si algo está realmente roto). */
export function reloadOnce(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0)
    if (Date.now() - last < 15_000) return false
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    /* sin sessionStorage: recargamos de todos modos */
  }
  window.location.reload()
  return true
}

type Listener = (pending: boolean) => void
let pending = false
let apply: ((reload?: boolean) => Promise<void>) | null = null
const listeners = new Set<Listener>()

export const updatePending = () => pending
export function onUpdatePending(fn: Listener): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Aplica la versión nueva ya (recarga). */
export function applyUpdate(): void {
  if (apply) void apply(true)
  else window.location.reload()
}

/** Momento seguro (cambio de página, app en segundo plano): si hay versión nueva, se aplica. */
export function applyUpdateIfPending(): void {
  if (pending) applyUpdate()
}

export function setupUpdates(): void {
  // Vite avisa cuando no pudo precargar un archivo de la versión anterior.
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    reloadOnce()
  })

  if (!('serviceWorker' in navigator)) return
  apply = registerSW({
    immediate: true,
    onNeedRefresh() {
      pending = true
      listeners.forEach((fn) => fn(true))
      if (document.visibilityState === 'hidden') applyUpdate()
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return
      const check = () => {
        if (navigator.onLine !== false) void registration.update().catch(() => {})
      }
      window.setInterval(check, 60_000)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
        else applyUpdateIfPending()
      })
    },
  })
}
