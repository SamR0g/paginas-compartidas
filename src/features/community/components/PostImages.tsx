import { useState } from 'react'
import { ImageViewer } from '@/components/ui/ImageViewer'
import { cn } from '@/utils/cn'
import { usePostImageUrls } from '../hooks'

/** Fotos de una publicación: cuadrícula (1–4) y vista grande con descarga. */
export function PostImages({ paths }: { paths: string[] }) {
  const urls = usePostImageUrls(paths)
  const [open, setOpen] = useState<number | null>(null)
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
              onClick={() => url && setOpen(i)}
              className={cn('overflow-hidden rounded-xl bg-sunken', paths.length === 1 ? 'max-h-96' : 'aspect-square', paths.length === 3 && i === 0 && 'col-span-2 aspect-[2/1]')}
            >
              {url && <img src={url} alt="Foto de la publicación" loading="lazy" className={cn('size-full', paths.length === 1 ? 'max-h-96 object-contain' : 'object-cover')} />}
            </button>
          )
        })}
      </div>
      {open !== null && urls && <ImageViewer images={urls.filter(Boolean)} index={open} onIndexChange={setOpen} onClose={() => setOpen(null)} name="foto-publicacion" />}
    </>
  )
}
