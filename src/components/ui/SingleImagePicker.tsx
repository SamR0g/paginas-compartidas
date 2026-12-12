import { useEffect, useMemo, useRef } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'

/** Elegir una sola imagen con vista previa. `current` es la URL de la imagen ya guardada (si hay). */
export function SingleImagePicker({ file, onChange, current, onRemoveCurrent, label }: { label?: string; file: File | null; onChange: (f: File | null) => void; current?: string | null; onRemoveCurrent?: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
  const shown = preview ?? current ?? null
  return (
    <div className="space-y-2">
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { onChange(e.target.files?.[0] ?? null); e.target.value = '' }} />
      {shown && (
        <div className="relative w-fit">
          <img src={shown} alt="Imagen seleccionada" className="max-h-48 rounded-xl" />
          <button type="button" aria-label="Quitar imagen" onClick={() => (preview ? onChange(null) : onRemoveCurrent?.())} className="absolute -right-2 -top-2 grid size-8 place-items-center rounded-full bg-ink text-paper">
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
      <Button type="button" variant="secondary" size="sm" onClick={() => input.current?.click()}>
        <ImagePlus className="size-4" aria-hidden /> {shown ? 'Cambiar imagen' : (label ?? 'Añadir imagen (opcional)')}
      </Button>
    </div>
  )
}
