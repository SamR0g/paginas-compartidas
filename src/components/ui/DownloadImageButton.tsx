import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'

/** Botón redondo para descargar una imagen (URL firmada) como archivo; si falla, la abre en otra pestaña. */
export function DownloadImageButton({ url, name = 'paginas-compartidas' }: { url: string; name?: string }) {
  const [busy, setBusy] = useState(false)

  async function download(e: React.MouseEvent) {
    e.stopPropagation()
    setBusy(true)
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error('fetch')
      const blob = await res.blob()
      const ext = blob.type.split('/')[1]?.split('+')[0] || 'webp'
      const href = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = href
      a.download = `${name}.${ext}`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(href), 2000)
    } catch {
      window.open(url, '_blank', 'noopener')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      aria-label="Descargar imagen"
      title="Descargar"
      disabled={busy}
      onClick={download}
      className="grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-60"
    >
      {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Download className="size-5" aria-hidden />}
    </button>
  )
}
