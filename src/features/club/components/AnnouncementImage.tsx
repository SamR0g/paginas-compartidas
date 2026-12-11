import { useState } from 'react'
import { X } from 'lucide-react'
import { DownloadImageButton } from '@/components/ui/DownloadImageButton'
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
      {open && url && (
        <div className="fixed inset-0 z-[150] grid place-items-center bg-black/85 p-4" role="dialog" aria-modal="true" onClick={() => setOpen(false)}>
          <img src={url} alt="Imagen del anuncio" className="max-h-[85vh] max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
          <div className="absolute right-4 top-4 flex gap-2">
            <DownloadImageButton url={url} name="anuncio" />
            <button type="button" aria-label="Cerrar" onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25">
              <X className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </>
  )
}

