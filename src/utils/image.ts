/**
 * Redimensiona y recomprime una imagen en el navegador antes de subirla.
 * Al redibujarla en un canvas se descartan los metadatos EXIF (incluida la ubicación GPS).
 */
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const MAX_IMAGE_INPUT_BYTES = 30 * 1024 * 1024

export class ImageError extends Error {}

/**
 * Exporta el canvas como WebP. Algunos navegadores (Safari en iPhones con iOS anterior al 17) no
 * saben crear WebP y en su lugar devuelven un PNG enorme que no cabe en el límite de subida; en ese
 * caso se exporta como JPEG sobre fondo blanco, que pesa una fracción.
 */
async function encodeCanvas(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  const toBlob = (c: HTMLCanvasElement, type: string) => new Promise<Blob | null>((resolve) => c.toBlob(resolve, type, quality))
  const webp = await toBlob(canvas, 'image/webp')
  if (webp && webp.type === 'image/webp') return webp
  const flat = document.createElement('canvas')
  flat.width = canvas.width
  flat.height = canvas.height
  const ctx = flat.getContext('2d')
  if (!ctx) throw new ImageError('Tu navegador no pudo procesar la imagen.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, flat.width, flat.height)
  ctx.drawImage(canvas, 0, 0)
  const jpeg = await toBlob(flat, 'image/jpeg')
  if (!jpeg) throw new ImageError('No se pudo preparar la imagen.')
  return jpeg
}

/** Tipo de contenido y extensión para subir una imagen ya comprimida. */
export const imageType = (blob: Blob) => (blob.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp')
export const imageExt = (blob: Blob) => (blob.type === 'image/jpeg' ? 'jpg' : 'webp')

export async function compressImage(file: File, maxSide = 512, quality = 0.85): Promise<Blob> {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new ImageError('Usa una imagen JPEG, PNG o WebP.')
  }
  if (file.size > MAX_IMAGE_INPUT_BYTES) {
    throw new ImageError('La imagen es demasiado pesada (máximo 30 MB).')
  }

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new ImageError('No se pudo leer la imagen.')
  })

  // Recorte cuadrado centrado.
  const side = Math.min(bitmap.width, bitmap.height)
  const sx = (bitmap.width - side) / 2
  const sy = (bitmap.height - side) / 2
  const target = Math.min(maxSide, side)

  const canvas = document.createElement('canvas')
  canvas.width = target
  canvas.height = target
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new ImageError('Tu navegador no pudo procesar la imagen.')
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, target, target)
  bitmap.close()

  return encodeCanvas(canvas, quality)
}

/** Portada de libro: conserva la proporción (sin recortar), lado mayor máx. 900 px, WebP sin EXIF. */
export async function compressCover(file: File, maxSide = 900, quality = 0.85): Promise<Blob> {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new ImageError('Usa una imagen JPEG, PNG o WebP.')
  }
  if (file.size > MAX_IMAGE_INPUT_BYTES) {
    throw new ImageError('La imagen es demasiado pesada (máximo 30 MB).')
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new ImageError('No se pudo leer la imagen.')
  })
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new ImageError('Tu navegador no pudo procesar la imagen.')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return encodeCanvas(canvas, quality)
}
