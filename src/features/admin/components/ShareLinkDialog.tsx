import { useEffect, useRef } from 'react'
import { MessageCircle, Share2 } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { CopyField } from '@/components/ui/CopyField'

interface ShareLinkDialogProps {
  open: boolean
  title: string
  description: string
  link: string
  /** Texto que acompaña al enlace al compartirlo por WhatsApp o el menú del sistema. */
  shareText: string
  warning?: string
  onClose: () => void
}

/** Muestra un enlace de un solo uso para copiarlo o compartirlo (sin enviar correos). */
export function ShareLinkDialog({ open, title, description, link, shareText, warning, onClose }: ShareLinkDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${link}`)}`

  async function nativeShare() {
    try {
      await navigator.share({ title, text: shareText, url: link })
    } catch {
      // la persona canceló el menú de compartir: no es un error
    }
  }

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-auto w-[min(94vw,32rem)] rounded-card border border-line bg-surface p-6 text-ink shadow-lift backdrop:bg-black/50"
    >
      <h2 className="text-2xl">{title}</h2>
      <p className="mt-2 text-sm text-ink-soft">{description}</p>

      <div className="mt-5 space-y-4">
        <CopyField label="Enlace" value={link} />
        <div className="flex flex-wrap gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-5 text-[0.95rem] font-medium transition hover:bg-sunken"
          >
            <MessageCircle className="size-4" aria-hidden />
            WhatsApp
          </a>
          {canShare && (
            <Button variant="secondary" onClick={() => void nativeShare()}>
              <Share2 className="size-4" aria-hidden />
              Compartir…
            </Button>
          )}
        </div>
        {warning && <Alert tone="info">{warning}</Alert>}
      </div>

      <div className="mt-6 flex justify-end">
        <Button onClick={onClose}>Listo</Button>
      </div>
    </dialog>
  )
}
