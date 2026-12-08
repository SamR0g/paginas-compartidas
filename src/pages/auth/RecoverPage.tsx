import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { updatePassword, verifyRecoveryToken } from '@/features/auth/api'
import { MIN_PASSWORD_LENGTH, newPasswordSchema, type NewPasswordValues } from '@/features/auth/schema'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'

/**
 * Recuperación de contraseña sin correo: la administración genera un enlace desde su panel.
 * El token se canjea solo al pulsar "Continuar" (no al abrir la página), para que una vista
 * previa del enlace en WhatsApp no lo consuma.
 */
export function RecoverPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const navigate = useNavigate()
  const online = useOnlineStatus()
  const [verified, setVerified] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordValues>({ resolver: zodResolver(newPasswordSchema) })

  async function onVerify() {
    if (!token) return
    setError(null)
    setVerifying(true)
    try {
      await verifyRecoveryToken(token)
      setVerified(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo validar el enlace.')
    } finally {
      setVerifying(false)
    }
  }

  async function onSubmit(values: NewPasswordValues) {
    setError(null)
    try {
      await updatePassword(values.password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar la contraseña.')
    }
  }

  if (!token) {
    return (
      <div>
        <p className="eyebrow">Recuperar acceso</p>
        <h1 className="mt-2 text-4xl">Pide tu enlace</h1>
        <p className="mt-3 text-ink-soft">
          Para restablecer tu contraseña, pide a quien administra el club que te genere un enlace de recuperación. Es válido por
          1 hora.
        </p>
        <p className="mt-6 text-sm">
          <Link to="/entrar" className="font-medium text-forest underline underline-offset-4">
            Volver a iniciar sesión
          </Link>
        </p>
      </div>
    )
  }

  if (!verified) {
    return (
      <div>
        <p className="eyebrow">Recuperar acceso</p>
        <h1 className="mt-2 text-4xl">Restablece tu contraseña</h1>
        <p className="mt-3 text-ink-soft">Pulsa continuar para validar tu enlace y elegir una contraseña nueva.</p>
        {error && <Alert tone="error" className="mt-6">{error}</Alert>}
        <Button className="mt-6 w-full" onClick={() => void onVerify()} loading={verifying} disabled={!online}>
          Continuar
        </Button>
      </div>
    )
  }

  return (
    <div>
      <p className="eyebrow">Recuperar acceso</p>
      <h1 className="mt-2 text-4xl">Elige tu nueva contraseña</h1>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
        <TextField
          label="Contraseña nueva"
          type="password"
          autoComplete="new-password"
          hint={`Al menos ${MIN_PASSWORD_LENGTH} caracteres.`}
          error={errors.password?.message}
          {...register('password')}
        />
        <TextField label="Repite la contraseña" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')} />
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" className="w-full" loading={isSubmitting} disabled={!online}>
          Guardar y entrar
        </Button>
      </form>
    </div>
  )
}
