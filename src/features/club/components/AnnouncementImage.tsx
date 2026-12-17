import { useState } from 'react'
import { ImageViewer } from '@/components/ui/ImageViewer'
import { useAnnouncementImageUrl } from '../hooks'

/** Imagen de un anuncio; al tocarla se ve completa y se puede descargar. */
export function AnnouncementImage({ path }: { path: string | null }) {
  const url = useAnnouncementImageUrl(path)
  const [open, setOpen] = useState(false)
  if (!path) return null
  return (
    <>
      <button type="button" aria-label="Ver imagen del anuncio" onClick={() => url && setOpen(true)} className="mt-3 block w-full overflow-hidden rounded-xl bg-sunken">
        {url ? <img src={url} alt="Imagen del anuncio" loading="lazy" className="max-h-80 w-full object-cover" /> : <span className="block h-40" />}
      </button>
      {open && url && <ImageViewer images={[url]} index={0} onClose={() => setOpen(false)} name="anuncio" />}
    </>
  )
}

