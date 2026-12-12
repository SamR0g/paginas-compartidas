import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { signInWithPassword } from '@/features/auth/api'
import { loginSchema, type LoginValues } from '@/features/auth/schema'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const online = useOnlineStatus()
  const [error, setError] = useState<string | null>(null)
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  async function onSubmit(values: LoginValues) {
    setError(null)
    try {
      await signInWithPassword(values.email, values.password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.')
    }
  }

  return (
    <div>
      <p className="eyebrow">Solo para integrantes</p>
      <h1 className="mt-2 text-4xl">Bienvenida, bienvenido</h1>
      <p className="mt-3 text-ink-soft">Entra con tu correo y contraseña para volver al club.</p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
        <TextField label="Correo" type="email" autoComplete="email" inputMode="email" error={errors.email?.message} {...register('email')} />
        <TextField label="Contraseña" type="password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" className="w-full" loading={isSubmitting} disabled={!online}>
          Entrar
        </Button>
      </form>

      <Link to="/demo" className="mt-6 flex min-h-12 w-full items-center justify-center rounded-full border border-line bg-transparent px-6 font-medium transition hover:bg-sunken">
        Entrar como espectador
      </Link>

      <p className="mt-6 text-sm text-ink-soft">
        ¿Olvidaste tu contraseña o aún no tienes cuenta? El acceso es por enlace: pídelo a quien administra el club.
      </p>
    </div>
  )
}
