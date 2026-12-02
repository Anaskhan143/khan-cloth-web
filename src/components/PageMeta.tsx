import { useEffect } from 'react'

const DEFAULT_TITLE = 'Khan Cloth and Tailoring Shop | Premium Fabrics'
const DEFAULT_DESCRIPTION =
  'Khan Cloth and Tailoring Shop — premium fabrics with free delivery all over Pakistan. Shop in F-8 Markaz, Islamabad.'

function setMeta(name: string, content: string, property = false) {
  const attr = property ? 'property' : 'name'
  let el = document.head.querySelector(`meta[${attr}="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

export function PageMeta({
  title,
  description,
  image,
}: {
  title?: string
  description?: string
  image?: string
}) {
  useEffect(() => {
    const nextTitle = title ? `${title} | Khan Cloth` : DEFAULT_TITLE
    document.title = nextTitle
    const desc = description || DEFAULT_DESCRIPTION
    setMeta('description', desc)
    setMeta('og:title', nextTitle, true)
    setMeta('og:description', desc, true)
    if (image) setMeta('og:image', image, true)
  }, [title, description, image])

  return null
}
