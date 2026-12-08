/**
 * Redimensiona y recomprime una imagen en el navegador antes de subirla.
 * Al redibujarla en un canvas se descartan los metadatos EXIF (incluida la ubicación GPS).
 */
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const MAX_IMAGE_INPUT_BYTES = 10 * 1024 * 1024

export class ImageError extends Error {}

export async function compressImage(file: File, maxSide = 512, quality = 0.85): Promise<Blob> {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new ImageError('Usa una imagen JPEG, PNG o WebP.')
  }
  if (file.size > MAX_IMAGE_INPUT_BYTES) {
    throw new ImageError('La imagen es demasiado pesada (máximo 10 MB).')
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

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
  if (!blob) throw new ImageError('No se pudo preparar la imagen.')
  return blob
}
