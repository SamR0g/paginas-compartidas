import { useState } from 'react'
import { X } from 'lucide-react'
import { DownloadImageButton } from '@/components/ui/DownloadImageButton'
import { cn } from '@/utils/cn'
import { usePostImageUrls } from '../hooks'

/** Fotos de una publicación: cuadrícula (1–4) y vista grande con descarga. */
export function PostImages({ paths }: { paths: string[] }) {
  const urls = usePostImageUrls(paths)
  const [open, setOpen] = useState<string | null>(null)
  if (paths.length === 0) return null
  return (
    <>
      <div className={cn('grid gap-2', paths.length === 1 ? 'grid-cols-1' : 'grid-cols-2')}>
        {paths.map((p, i) => {
          const url = urls?.[i]
          return (
            <button
              key={p}
              type="button"
              aria-label="Ver foto"
              onClick={() => url && setOpen(url)}
              className={cn('overflow-hidden rounded-xl bg-sunken', paths.length === 1 ? 'max-h-96' : 'aspect-square', paths.length === 3 && i === 0 && 'col-span-2 aspect-[2/1]')}
            >
              {url && <img src={url} alt="Foto de la publicación" loading="lazy" className={cn('size-full', paths.length === 1 ? 'max-h-96 object-contain' : 'object-cover')} />}
            </button>
          )
        })}
      </div>
      {open && (
        <div className="fixed inset-0 z-[150] grid place-items-center bg-black/85 p-4" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <img src={open} alt="Foto de la publicación" className="max-h-[85vh] max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
          <div className="absolute right-4 top-4 flex gap-2">
            <DownloadImageButton url={open} name="foto-publicacion" />
            <button type="button" aria-label="Cerrar" onClick={() => setOpen(null)} className="grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25">
              <X className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
