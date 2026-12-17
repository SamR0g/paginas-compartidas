import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LogOut, Pencil } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { TextField } from '@/components/ui/Field'
import { updatePassword } from '@/features/auth/api'
import { MIN_PASSWORD_LENGTH, newPasswordSchema, type NewPasswordValues } from '@/features/auth/schema'
import { AvatarUpload } from '@/features/profile/components/AvatarUpload'
import { ProfileForm } from '@/features/profile/components/ProfileForm'
import { ProfileSummary } from '@/features/profile/components/ProfileSummary'
import { FireplaceProfileCard } from '@/features/letters/components/SeasonCards'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'

function ChangePassword() {
  const online = useOnlineStatus()
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordValues>({ resolver: zodResolver(newPasswordSchema) })

  async function onSubmit(values: NewPasswordValues) {
    setMessage(null)
    try {
      await updatePassword(values.password)
      reset()
      setMessage({ tone: 'success', text: 'Contraseña actualizada.' })
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'No se pudo cambiar la contraseña.' })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <TextField
        label="Contraseña nueva"
        type="password"
        autoComplete="new-password"
        hint={`Al menos ${MIN_PASSWORD_LENGTH} caracteres.`}
        error={errors.password?.message}
        {...register('password')}
      />
      <TextField label="Repite la contraseña" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')} />
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      <Button type="submit" variant="secondary" loading={isSubmitting} disabled={!online}>
        Cambiar contraseña
      </Button>
    </form>
  )
}

export function ProfilePage() {
  const { profile, signOut } = useAuth()
  const [editing, setEditing] = useState(false)
  if (!profile) return null

  return (
    <div className="space-y-8">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Tu perfil</p>
          <h1 className="mt-2 text-4xl">Tu espacio</h1>
        </div>
        {!editing && (
          <Button variant="secondary" onClick={() => setEditing(true)}>
            <Pencil className="size-4" aria-hidden />
            Editar
          </Button>
        )}
      </header>

      {editing ? (
        <Card className="space-y-8">
          <AvatarUpload profile={profile} />
          <ProfileForm profile={profile} onSaved={() => setEditing(false)} onCancel={() => setEditing(false)} />
        </Card>
      ) : (
        <div className="space-y-4">
        <ProfileSummary profile={profile} />
        <FireplaceProfileCard userId={profile.id} />
        <Link to="/pasaporte" className="inline-flex min-h-11 items-center text-sm font-medium text-forest underline underline-offset-4">
          Ver mi pasaporte de lectura, insignias y calendario →
        </Link>
        </div>
      )}

      <Card className="space-y-4">
        <h2 className="text-2xl">Seguridad</h2>
        <ChangePassword />
      </Card>

      <Button variant="ghost" onClick={() => void signOut()}>
        <LogOut className="size-4" aria-hidden />
        Cerrar sesión
      </Button>
    </div>
  )
}
