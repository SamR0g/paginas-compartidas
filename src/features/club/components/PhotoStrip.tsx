import { useState } from 'react'
import { X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DownloadImageButton } from '@/components/ui/DownloadImageButton'
import { useMeetingPhotos, usePhotoUrl } from '../hooks'
import type { MeetingPhoto } from '../api'

function Tile({ photo, extra, onOpen }: { photo: MeetingPhoto; extra: number; onOpen: (url: string) => void }) {
  const url = usePhotoUrl(photo.path)
  return (
    <button type="button" onClick={() => url && onOpen(url)} className="relative aspect-square overflow-hidden rounded-lg bg-sunken" aria-label="Ver foto">
      {url && <img src={url} alt="Foto de la reunión" loading="lazy" className="size-full object-cover" />}
      {extra > 0 && <span className="absolute inset-0 grid place-items-center bg-black/55 text-xl font-medium text-white">+{extra}</span>}
    </button>
  )
}

/** Fotos que una persona subió a una reunión, dentro de una publicación de la Comunidad. */
export function PhotoStrip({ meetingId, authorId }: { meetingId: string; authorId: string }) {
  const photos = useMeetingPhotos([meetingId])
  const [open, setOpen] = useState<string | null>(null)
  const mine = (photos.data ?? []).filter((p) => p.uploaded_by === authorId)
  if (mine.length === 0) return null
  const shown = mine.slice(0, 6)
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {shown.map((p, i) => <Tile key={p.id} photo={p} extra={i === 5 ? mine.length - 6 : 0} onOpen={setOpen} />)}
      </div>
      <Link to="/reuniones" className="text-sm text-forest underline-offset-4 hover:underline">Ver la reunión</Link>
      {open && (
        <div className="fixed inset-0 z-[150] grid place-items-center bg-black/85 p-4" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <img src={open} alt="Foto de la reunión" className="max-h-[85vh] max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
          <div className="absolute right-4 top-4 flex gap-2">
            <DownloadImageButton url={open} name="foto-reunion" />
            <button type="button" aria-label="Cerrar" onClick={() => setOpen(null)} className="grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25">
              <X className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
