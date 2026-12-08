import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/providers/AuthProvider'
import { Card } from '@/components/ui/Card'
import { AvatarUpload } from '@/features/profile/components/AvatarUpload'
import { ProfileForm } from '@/features/profile/components/ProfileForm'
import { firstName } from '@/utils/format'

/** Primer ingreso: completar el perfil antes de entrar al club. */
export function WelcomePage() {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  if (!profile) return null
  if (profile.onboarded_at) return <Navigate to="/" replace />

  return (
    <div className="min-h-dvh bg-paper px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-xl">
        <p className="eyebrow">Bienvenida, bienvenido</p>
        <h1 className="mt-2 text-4xl">Hola, {firstName(profile.full_name)}</h1>
        <p className="mt-3 text-ink-soft">Cuéntale al club quién eres. Podrás cambiar todo esto cuando quieras desde tu perfil.</p>

        <Card className="mt-8 space-y-8">
          <AvatarUpload profile={profile} />
          <ProfileForm profile={profile} finishOnboarding submitLabel="Entrar al club" onSaved={() => navigate('/', { replace: true })} />
        </Card>

        <button type="button" onClick={() => void signOut()} className="mt-6 text-sm text-ink-soft underline underline-offset-4">
          Cerrar sesión
        </button>
      </div>
    </div>
  )
}
