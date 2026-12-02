import { fabricImageSrc } from '../lib/images'

type FabricPhotoProps = {
  src?: string
  alt: string
  width: number
  className?: string
  eager?: boolean
}

export function FabricPhoto({ src, alt, width, className, eager }: FabricPhotoProps) {
  const displaySrc = fabricImageSrc(src, width)
  if (!displaySrc) return null

  return (
    <img
      className={className}
      src={displaySrc}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : 'low'}
      onError={(event) => {
        if (src && event.currentTarget.src !== src) {
          event.currentTarget.src = src
        }
      }}
    />
  )
}
