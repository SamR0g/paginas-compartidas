import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ImageViewer } from '@/components/ui/ImageViewer'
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
      {open && <ImageViewer images={[open]} index={0} onClose={() => setOpen(null)} name="foto-reunion" />}
    </>
  )
}
