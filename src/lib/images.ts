const MAX_EDGE = 1600
const JPEG_QUALITY = 0.82

export function fabricImageSrc(url: string | undefined, width: number) {
  if (!url) return undefined
  try {
    const parsed = new URL(url)
    if (!parsed.pathname.includes('/storage/v1/object/public/')) return url
    parsed.pathname = parsed.pathname.replace(
      '/storage/v1/object/public/',
      '/storage/v1/render/image/public/',
    )
    parsed.searchParams.set('width', String(width))
    parsed.searchParams.set('resize', 'contain')
    parsed.searchParams.set('quality', '75')
    return parsed.toString()
  } catch {
    return url
  }
}

export async function compressImageFile(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) return file

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    return file
  }
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
  )
  if (!blob) return file
  const base = file.name.replace(/\.[^.]+$/, '') || 'photo'
  return new File([blob], `${base}.jpg`, { type: 'image/jpeg' })
}
