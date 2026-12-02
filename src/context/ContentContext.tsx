import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { fabrics as staticFabrics, type Fabric } from '../data/fabrics'
import { faqs as staticFaqs, type FaqItem } from '../data/faq'
import { metersGuide as staticMeters, type MeterGuideItem } from '../data/metersGuide'
import { reviews as staticReviews, type Review } from '../data/reviews'
import { readContentCache, writeContentCache } from '../lib/contentCache'
import {
  fetchFabrics,
  fetchFaqs,
  fetchMeters,
  fetchReviews,
  isSupabaseConfigured,
} from '../lib/contentApi'

type ContentContextValue = {
  ready: boolean
  usingLive: boolean
  fabrics: Fabric[]
  faqs: FaqItem[]
  reviews: Review[]
  meters: MeterGuideItem[]
  refresh: () => Promise<void>
  getFabricById: (id: string) => Fabric | undefined
}

const ContentContext = createContext<ContentContextValue | null>(null)

const cached = typeof sessionStorage === 'undefined' ? null : readContentCache()
const initialStatic = !isSupabaseConfigured

export function ContentProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(initialStatic)
  const [fabrics, setFabrics] = useState<Fabric[]>(
    cached?.fabrics ?? (initialStatic ? staticFabrics : []),
  )
  const [faqs, setFaqs] = useState<FaqItem[]>(cached?.faqs ?? (initialStatic ? staticFaqs : []))
  const [reviews, setReviews] = useState<Review[]>(
    cached?.reviews ?? (initialStatic ? staticReviews : []),
  )
  const [meters, setMeters] = useState<MeterGuideItem[]>(
    cached?.meters ?? (initialStatic ? staticMeters : []),
  )

  const refresh = useCallback(async () => {
    try {
      const [fabricsResult, faqsResult, reviewsResult, metersResult] = await Promise.allSettled([
        fetchFabrics(),
        fetchFaqs(),
        fetchReviews(),
        fetchMeters(),
      ])
      // If the database can't be reached, keep the last good copy — or the built-in
      // catalogue — so the shop never shows up empty.
      const nextFabrics =
        fabricsResult.status === 'fulfilled'
          ? fabricsResult.value
          : cached?.fabrics?.length
            ? null
            : staticFabrics
      const nextFaqs = faqsResult.status === 'fulfilled' ? faqsResult.value : staticFaqs
      const nextReviews = reviewsResult.status === 'fulfilled' ? reviewsResult.value : staticReviews
      const nextMeters = metersResult.status === 'fulfilled' ? metersResult.value : staticMeters

      if (nextFabrics) setFabrics(nextFabrics)
      setFaqs(nextFaqs)
      setReviews(nextReviews)
      setMeters(nextMeters)
      writeContentCache({
        fabrics: nextFabrics ?? cached?.fabrics ?? (initialStatic ? staticFabrics : []),
        faqs: nextFaqs,
        reviews: nextReviews,
        meters: nextMeters,
      })
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return (
    <ContentContext.Provider
      value={{
        ready,
        usingLive: isSupabaseConfigured,
        fabrics,
        faqs,
        reviews,
        meters,
        refresh,
        getFabricById: (id) => fabrics.find((f) => f.id === id),
      }}
    >
      {children}
    </ContentContext.Provider>
  )
}

export function useContent() {
  const ctx = useContext(ContentContext)
  if (!ctx) throw new Error('useContent must be used within ContentProvider')
  return ctx
}
