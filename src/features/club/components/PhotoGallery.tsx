import { useRef, useState } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { ImageViewer } from '@/components/ui/ImageViewer'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { ImageError } from '@/utils/image'
import { useDeletePhoto, usePhotoUrl, useUploadPhotos } from '../hooks'
import type { MeetingPhoto } from '../api'

function Thumb({ photo, onOpen }: { photo: MeetingPhoto; onOpen: (url: string) => void }) {
  const url = usePhotoUrl(photo.path)
  return (
    <button type="button" onClick={() => url && onOpen(url)} className="aspect-square overflow-hidden rounded-lg bg-sunken" aria-label="Ver foto">
      {url && <img src={url} alt="Foto de la reunión" loading="lazy" className="size-full object-cover transition hover:scale-105" />}
    </button>
  )
}

/** Galería de la reunión: cualquier integrante sube; borra quien subió la foto o el staff. */
export function PhotoGallery({ meetingId, userId, canManage, photos }: { meetingId: string; userId: string; canManage: boolean; photos: MeetingPhoto[] }) {
  const upload = useUploadPhotos(userId, meetingId)
  const remove = useDeletePhoto()
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState<{ url: string; photo?: MeetingPhoto } | null>(null)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-medium">Fotos {photos.length > 0 && <span className="text-ink-soft">({photos.length})</span>}</h4>
        <Button size="sm" variant="secondary" loading={upload.isPending} onClick={() => input.current?.click()}>
          <Camera className="size-4" aria-hidden /> Subir fotos
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []).slice(0, 10)
            e.target.value = ''
            if (files.length) upload.mutate(files)
          }}
        />
      </div>
      {upload.isError && (
        <Alert tone="error">{upload.error instanceof ImageError ? upload.error.message : 'No se pudieron subir las fotos. Intenta de nuevo.'}</Alert>
      )}
      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((p) => (
            <Thumb key={p.id} photo={p} onOpen={(url) => setOpen({ url, photo: p })} />
          ))}
        </div>
      )}

      {open && (
        <ImageViewer
          images={[open.url]}
          index={0}
          onClose={() => setOpen(null)}
          name="foto-reunion"
          actions={
            open.photo && (open.photo.uploaded_by === userId || canManage) ? (
              <button
                type="button"
                aria-label="Eliminar foto"
                disabled={remove.isPending}
                onClick={() => remove.mutate(open.photo as MeetingPhoto, { onSuccess: () => setOpen(null) })}
                className="grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-danger"
              >
                <Trash2 className="size-5" aria-hidden />
              </button>
            ) : null
          }
        />
      )}
    </div>
  )
}
