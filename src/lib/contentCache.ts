import type { Fabric } from '../data/fabrics'
import type { FaqItem } from '../data/faq'
import type { MeterGuideItem } from '../data/metersGuide'
import type { Review } from '../data/reviews'

const CACHE_KEY = 'kc-content-v3'

export type CachedContent = {
  fabrics: Fabric[]
  faqs: FaqItem[]
  reviews: Review[]
  meters: MeterGuideItem[]
}

export function readContentCache(): CachedContent | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CachedContent
    if (!Array.isArray(parsed.fabrics)) return null
    return parsed
  } catch {
    return null
  }
}

export function writeContentCache(content: CachedContent) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(content))
  } catch {
    /* quota / private mode */
  }
}
