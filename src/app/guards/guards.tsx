import { useEffect, type ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/app/providers/AuthProvider'
import { FullScreenLoader } from '@/components/ui/Spinner'
import { Button } from '@/components/ui/Button'
import { OfflineScreen } from '@/components/feedback/OfflineBanner'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import type { UserRole } from '@/types'

function Message({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper px-6">
      <div className="max-w-sm text-center">
        <h1 className="text-3xl">{title}</h1>
        <p className="mt-3 text-ink-soft">{text}</p>
        <div className="mt-6 flex justify-center gap-2">{children}</div>
      </div>
    </div>
  )
}

/**
 * Exige sesión y un perfil activo. Resuelve todos los estados intermedios
 * (cargando, sin conexión, error, cuenta incompleta o desactivada) para que las
 * páginas hijas puedan asumir que `profile` existe.
 */
export function RequireAuth() {
  const { initializing, session, profile, profileLoading, profileError, profileMissing, signOut, refetchProfile } = useAuth()
  const online = useOnlineStatus()
  const location = useLocation()

  const disabled = profile?.status === 'disabled'
  useEffect(() => {
    // Una cuenta desactivada cierra su sesión en el dispositivo.
    if (disabled) void signOut()
  }, [disabled, signOut])

  if (initializing || profileLoading) return <FullScreenLoader />
  if (!session) return <Navigate to="/entrar" replace state={{ from: location.pathname }} />

  if (profileError) {
    return online ? (
      <Message title="No pudimos cargar tu cuenta" text="Hubo un problema al conectar con el servidor.">
        <Button onClick={refetchProfile}>Reintentar</Button>
        <Button variant="ghost" onClick={() => void signOut()}>
          Cerrar sesión
        </Button>
      </Message>
    ) : (
      <OfflineScreen onRetry={refetchProfile} />
    )
  }

  if (profileMissing) {
    return (
      <Message title="Tu cuenta no está habilitada" text="Tu acceso no está completo. Pide a quien administra el club que te envíe una invitación nueva.">
        <Button onClick={() => void signOut()}>Cerrar sesión</Button>
      </Message>
    )
  }

  if (!profile) return <FullScreenLoader />

  if (disabled) {
    return <Message title="Cuenta desactivada" text="Tu acceso al club fue desactivado. Si crees que es un error, habla con la administración." />
  }

  return <Outlet />
}

/** Si el perfil no está completo, manda a /bienvenida. */
export function RequireOnboarded() {
  const { profile } = useAuth()
  if (profile && !profile.onboarded_at) return <Navigate to="/bienvenida" replace />
  return <Outlet />
}

/** Restringe una ruta a ciertos roles. La seguridad real está en RLS; esto es solo experiencia. */
export function RequireRole({ roles }: { roles: UserRole[] }) {
  const { profile } = useAuth()
  if (!profile || !roles.includes(profile.role)) return <Navigate to="/" replace />
  return <Outlet />
}

/** Para /entrar, /invitacion, etc.: si ya hay sesión, no tiene sentido mostrarlas. */
export function RedirectIfSignedIn() {
  const { initializing, session } = useAuth()
  if (initializing) return <FullScreenLoader />
  if (session) return <Navigate to="/" replace />
  return <Outlet />
}
