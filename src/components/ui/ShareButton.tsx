import { Share2 } from 'lucide-react'
import { whatsappUrl } from '@/utils/share'
import { cn } from '@/utils/cn'

/** Abre WhatsApp con el mensaje listo para mandarlo al grupo del club. */
export function ShareButton({ text, label = 'Compartir en WhatsApp', className }: { text: string; label?: string; className?: string }) {
  return (
    <a
      href={whatsappUrl(text)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex min-h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface px-3.5 text-sm font-medium text-ink transition hover:bg-sunken active:scale-[0.98] max-lg:min-h-11 max-lg:px-5 max-lg:text-[0.95rem]',
        className,
      )}
    >
      <Share2 className="size-4" aria-hidden />
      {label}
    </a>
  )
}
