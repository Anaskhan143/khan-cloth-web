import { compressImageFile } from './images'
import { adminUpload } from './adminApi'

function isHeicLike(file: File) {
  const type = file.type.toLowerCase()
  const name = file.name.toLowerCase()
  return (
    type === 'image/heic' ||
    type === 'image/heif' ||
    name.endsWith('.heic') ||
    name.endsWith('.heif')
  )
}

function isLikelyImage(file: File) {
  if (file.type.startsWith('image/')) return true
  if (isHeicLike(file)) return true
  return /\.(jpe?g|png|gif|webp|bmp|avif|heic|heif)$/i.test(file.name)
}

async function convertHeicIfNeeded(file: File): Promise<File> {
  const looksHeic = isHeicLike(file)
  if (!looksHeic) return file

  const { heicTo, isHeic } = await import('heic-to')
  const detectedHeic = looksHeic || (await isHeic(file).catch(() => false))
  if (!detectedHeic) return file

  const blob = await heicTo({
    blob: file,
    type: 'image/jpeg',
    quality: 0.92,
  })
  const base = file.name.replace(/\.(heic|heif)$/i, '') || 'photo'
  return new File([blob], `${base}.jpg`, { type: 'image/jpeg' })
}

/** Convert (HEIC → JPEG), shrink, and upload a photo; returns its public URL. */
export async function uploadFabricImage(file: File, folder: string): Promise<string> {
  if (!isLikelyImage(file)) throw new Error('Please choose an image file.')
  const converted = await convertHeicIfNeeded(file)
  const ready = await compressImageFile(converted)
  return adminUpload(ready, folder.replace(/^\/+|\/+$/g, ''))
}
