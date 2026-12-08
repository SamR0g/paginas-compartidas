import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { UsernameTakenError } from '../api'
import { useUpdateProfile } from '../hooks'
import { profileSchema, type ProfileFormValues } from '../schema'
import type { Profile } from '@/types'

interface ProfileFormProps {
  profile: Profile
  /** En el primer ingreso, al guardar se marca el perfil como completo. */
  finishOnboarding?: boolean
  submitLabel?: string
  onSaved?: () => void
  onCancel?: () => void
}

export function ProfileForm({ profile, finishOnboarding, submitLabel = 'Guardar cambios', onSaved, onCancel }: ProfileFormProps) {
  const online = useOnlineStatus()
  const update = useUpdateProfile(profile.id)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: profile.full_name,
      username: profile.username ?? '',
      bio: profile.bio ?? '',
      favorite_author: profile.favorite_author ?? '',
      favorite_book_title: profile.favorite_book_title ?? '',
    },
  })

  async function onSubmit(values: ProfileFormValues) {
    setFormError(null)
    try {
      await update.mutateAsync({ values, finishOnboarding })
      onSaved?.()
    } catch (err) {
      if (err instanceof UsernameTakenError) setError('username', { message: err.message })
      else setFormError('No se pudo guardar. Revisa tu conexión e intenta de nuevo.')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <TextField label="Nombre" autoComplete="name" error={errors.full_name?.message} {...register('full_name')} />
      <TextField
        label="Nombre de usuario"
        hint="Así te verán en el club. Solo minúsculas, números y guion bajo."
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        error={errors.username?.message}
        {...register('username')}
      />
      <TextAreaField label="Sobre ti" hint="Opcional · hasta 500 caracteres" error={errors.bio?.message} {...register('bio')} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Autor favorito" error={errors.favorite_author?.message} {...register('favorite_author')} />
        <TextField label="Libro favorito" error={errors.favorite_book_title?.message} {...register('favorite_book_title')} />
      </div>

      {formError && <Alert tone="error">{formError}</Alert>}
      {!online && <Alert tone="info">Sin conexión: podrás guardar cuando vuelva el internet. Tus cambios siguen aquí.</Alert>}

      <div className="flex flex-wrap justify-end gap-2">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel} disabled={update.isPending}>
            Cancelar
          </Button>
        )}
        <Button type="submit" loading={update.isPending} disabled={!online || (!finishOnboarding && !isDirty)}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
