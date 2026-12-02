import { fabrics as staticFabrics, type Fabric, type FabricColor } from '../data/fabrics'
import { faqs as staticFaqs, type FaqItem } from '../data/faq'
import { metersGuide as staticMeters, type MeterGuideItem } from '../data/metersGuide'
import { reviews as staticReviews, type Review } from '../data/reviews'
import { adminSeed } from './adminApi'

export type DbFabric = {
  id: string
  name: string
  category: string
  price_per_meter: number
  note: string
  description: string
  colors: unknown
  image: string | null
  sort_order: number
}

export type SiteContent = {
  fabrics: Fabric[]
  faqs: FaqItem[]
  reviews: Review[]
  meters: MeterGuideItem[]
}

function mapFabric(row: DbFabric): Fabric {
  return {
    id: row.id,
    name: row.name,
    category: row.category as Fabric['category'],
    pricePerMeter: row.price_per_meter,
    note: row.note,
    description: row.description,
    colors: (Array.isArray(row.colors) ? row.colors : []) as FabricColor[],
    image: row.image ?? undefined,
    dummy: true,
  }
}

export const staticContent: SiteContent = {
  fabrics: staticFabrics,
  faqs: staticFaqs,
  reviews: staticReviews,
  meters: staticMeters,
}

/**
 * Loads live content from /api/content (Neon). Returns null when the database
 * is not connected or can't be reached within a few seconds.
 */
export async function fetchContent(): Promise<SiteContent | null> {
  try {
    // Admin always wants the newest data, so skip the CDN cache there.
    const url = window.location.pathname.startsWith('/admin')
      ? `/api/content?fresh=${Date.now()}`
      : '/api/content'
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) })
    if (!res.ok || !res.headers.get('content-type')?.includes('json')) return null
    const data = (await res.json()) as {
      fabrics: DbFabric[]
      faqs: FaqItem[]
      reviews: Array<Omit<Review, 'dummy'>>
      meters: MeterGuideItem[]
    }
    return {
      fabrics: data.fabrics.map(mapFabric),
      // Empty tables fall back to the built-in text so the site never looks broken.
      faqs: data.faqs.length ? data.faqs : staticFaqs,
      reviews: data.reviews.length
        ? data.reviews.map((r) => ({ ...r, dummy: true as const }))
        : staticReviews,
      meters: data.meters.length ? data.meters : staticMeters,
    }
  } catch {
    return null
  }
}

/** Copies the built-in fabrics, FAQs, reviews and meters guide into the database. */
export async function seedStarterContent() {
  await adminSeed({
    fabrics: staticFabrics.map((f, i) => ({
      id: f.id,
      name: f.name,
      category: f.category,
      price_per_meter: f.pricePerMeter,
      note: f.note,
      description: f.description,
      colors: f.colors,
      image: f.image ?? null,
      sort_order: i,
    })),
    faqs: staticFaqs.map((f, i) => ({ id: f.id, question: f.question, answer: f.answer, sort_order: i })),
    reviews: staticReviews.map((r, i) => ({
      id: r.id,
      name: r.name,
      city: r.city,
      text: r.text,
      sort_order: i,
    })),
    meters_guide: staticMeters.map((m, i) => ({
      id: m.id,
      label: m.label,
      meters: m.meters,
      note: m.note,
      sort_order: i,
    })),
  })
}
