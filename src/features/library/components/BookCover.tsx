import { useState } from 'react'
import { BookOpen } from 'lucide-react'
import { cn } from '@/utils/cn'

/** Portada con respaldo: si no hay imagen o falla la carga, se muestra un lomo con el título. */
export function BookCover({ title, url, className }: { title: string; url: string | null; className?: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={cn('relative aspect-[2/3] overflow-hidden rounded-lg border border-line bg-sunken shadow-soft', className)}>
      {url && !failed ? (
        <img
          src={url}
          alt={`Portada de ${title}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-2 p-3 text-center">
          <BookOpen className="size-6 text-bronze" aria-hidden />
          <span className="line-clamp-4 font-serif text-sm leading-tight">{title}</span>
        </div>
      )}
    </div>
  )
}
