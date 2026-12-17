import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ImageViewer } from '@/components/ui/ImageViewer'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { formatDateTime, timeAgo } from '@/utils/format'
import { useDeletePhoto, usePhotoUrl, useRecentPhotos } from '../hooks'
import type { RecentPhoto } from '../api'

function Tile({ photo, onOpen }: { photo: RecentPhoto; onOpen: (url: string) => void }) {
  const url = usePhotoUrl(photo.path)
  return (
    <button type="button" onClick={() => url && onOpen(url)} className="group relative aspect-square overflow-hidden rounded-xl bg-sunken" aria-label={`Foto de ${photo.meeting?.title ?? 'una reunión'}`}>
      {url && <img src={url} alt="" loading="lazy" className="size-full object-cover transition group-hover:scale-105" />}
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 text-left text-xs text-white">
        <span className="line-clamp-1 font-medium">{photo.meeting?.title}</span>
      </span>
    </button>
  )
}

/** Fotos de las reuniones, de la más reciente a la más antigua, para verlas desde la Comunidad. */
export function PhotosFeed({ userId, isStaff }: { userId: string; isStaff: boolean }) {
  const photos = useRecentPhotos()
  const remove = useDeletePhoto()
  const [open, setOpen] = useState<{ url: string; photo: RecentPhoto } | null>(null)

  if (photos.isLoading) return <Spinner />
  if (photos.isError) return <ErrorState onRetry={() => photos.refetch()} />
  if ((photos.data?.length ?? 0) === 0) {
    return (
      <EmptyState
        title="Aún no hay fotos"
        description="Sube las de tu próxima reunión desde la pestaña Reuniones del Club."
        action={<Link to="/reuniones" className="font-medium text-forest underline underline-offset-4">Ir a reuniones</Link>}
      />
    )
  }
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.data?.map((p) => <Tile key={p.id} photo={p} onOpen={(url) => setOpen({ url, photo: p })} />)}
      </div>
      {open && (
        <ImageViewer
          images={[open.url]}
          index={0}
          onClose={() => setOpen(null)}
          name="foto-reunion"
          caption={
            <>
              {open.photo.meeting?.title} · {open.photo.meeting && formatDateTime(open.photo.meeting.starts_at)}
              <br />
              Subida por {open.photo.uploader?.full_name ?? 'un integrante'} {timeAgo(open.photo.created_at)}
            </>
          }
          actions={
            open.photo.uploaded_by === userId || isStaff ? (
              <button type="button" aria-label="Eliminar foto" disabled={remove.isPending} onClick={() => remove.mutate(open.photo, { onSuccess: () => setOpen(null) })} className="grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-danger">
                <Trash2 className="size-5" aria-hidden />
              </button>
            ) : null
          }
        />
      )}
    </>
  )
}
