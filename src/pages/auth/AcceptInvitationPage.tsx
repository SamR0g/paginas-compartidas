import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { ApiError } from '@/integrations/supabase/functions'
import { acceptInvitation, checkInvitation, signInWithPassword } from '@/features/auth/api'
import { acceptInvitationSchema, MIN_PASSWORD_LENGTH, type AcceptInvitationValues } from '@/features/auth/schema'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'

export function AcceptInvitationPage() {
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const online = useOnlineStatus()
  const [error, setError] = useState<string | null>(null)

  const check = useQuery({
    queryKey: ['invitation-check', token],
    queryFn: () => checkInvitation(token),
    retry: 1,
    staleTime: 0,
  })

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AcceptInvitationValues>({ resolver: zodResolver(acceptInvitationSchema) })

  async function onSubmit(values: AcceptInvitationValues) {
    setError(null)
    try {
      await acceptInvitation({ token, email: values.email, password: values.password, full_name: values.full_name })
      // La cuenta ya existe: se inicia sesión y se pasa a completar el perfil.
      await signInWithPassword(values.email, values.password)
      navigate('/bienvenida', { replace: true })
    } catch (err) {
      if (err instanceof ApiError || err instanceof Error) setError(err.message)
      else setError('No se pudo crear la cuenta. Intenta de nuevo.')
    }
  }

  if (check.isLoading) {
    return (
      <div className="grid place-items-center py-20">
        <Spinner className="size-7" label="Comprobando tu invitación" />
      </div>
    )
  }

  if (check.isError) {
    return <ErrorState description="No pudimos comprobar tu invitación. Revisa tu conexión e intenta de nuevo." onRetry={() => void check.refetch()} />
  }

  if (!check.data?.valid) {
    return (
      <div>
        <p className="eyebrow">Invitación</p>
        <h1 className="mt-2 text-4xl">Este enlace ya no sirve</h1>
        <p className="mt-3 text-ink-soft">
          Puede haber caducado, haberse usado o haber sido revocado. Pide a quien administra el club que te envíe uno nuevo.
        </p>
        <p className="mt-6 text-sm text-ink-soft">¿Ya creaste tu cuenta? Entra con tu correo y contraseña.</p>
        <Link
          to="/entrar"
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-forest px-6 font-medium text-forest-ink transition hover:opacity-90 max-lg:min-h-12"
        >
          Iniciar sesión
        </Link>
      </div>
    )
  }

  return (
    <div>
      <p className="eyebrow">Estás invitado</p>
      <h1 className="mt-2 text-4xl">Crea tu cuenta</h1>
      <p className="mt-3 text-ink-soft">Después de crear tu cuenta completarás tu perfil.</p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
        <TextField label="Tu nombre" autoComplete="name" error={errors.full_name?.message} {...register('full_name')} />
        <TextField
          label="Correo"
          type="email"
          autoComplete="email"
          inputMode="email"
          hint="Lo usarás para iniciar sesión. No te enviaremos correos."
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          hint={`Al menos ${MIN_PASSWORD_LENGTH} caracteres.`}
          error={errors.password?.message}
          {...register('password')}
        />
        <TextField label="Repite la contraseña" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')} />
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" className="w-full" loading={isSubmitting} disabled={!online}>
          Crear cuenta y entrar
        </Button>
      </form>

      <div className="mt-8 border-t border-line pt-6">
        <p className="text-sm text-ink-soft">¿Ya tienes cuenta?</p>
        <Link
          to="/entrar"
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full border border-line px-6 font-medium transition hover:bg-sunken max-lg:min-h-12"
        >
          Iniciar sesión
        </Link>
      </div>
    </div>
  )
}
