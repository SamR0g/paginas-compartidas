import { useRef, useState } from 'react'
import { Camera } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Alert'
import { ImageError } from '@/utils/image'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { useAvatarUrl, useUploadAvatar } from '../hooks'
import type { Profile } from '@/types'

/** Foto de perfil: se recorta, se recomprime en el navegador (sin EXIF) y se sube al bucket privado. */
export function AvatarUpload({ profile }: { profile: Profile }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const online = useOnlineStatus()
  const url = useAvatarUrl(profile.avatar_path)
  const upload = useUploadAvatar(profile.id, profile.avatar_path)

  async function onFile(file: File | undefined) {
    if (!file) return
    setError(null)
    try {
      await upload.mutateAsync(file)
    } catch (err) {
      setError(err instanceof ImageError ? err.message : 'No se pudo subir la foto. Intenta de nuevo.')
    } finally {
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="flex items-center gap-5">
      <Avatar name={profile.full_name} url={url} size="lg" />
      <div className="space-y-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          id="avatar-input"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        <Button
          variant="secondary"
          size="sm"
          loading={upload.isPending}
          disabled={!online}
          onClick={() => inputRef.current?.click()}
        >
          <Camera className="size-4" aria-hidden />
          {profile.avatar_path ? 'Cambiar foto' : 'Subir foto'}
        </Button>
        <p className="text-xs text-ink-soft">JPEG, PNG o WebP. Se recorta en cuadrado.</p>
        {error && <Alert tone="error">{error}</Alert>}
      </div>
    </div>
  )
}
