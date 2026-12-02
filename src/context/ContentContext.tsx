import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Fabric } from '../data/fabrics'
import type { FaqItem } from '../data/faq'
import type { MeterGuideItem } from '../data/metersGuide'
import type { Review } from '../data/reviews'
import { readContentCache, writeContentCache } from '../lib/contentCache'
import { fetchContent, staticContent, type SiteContent } from '../lib/contentApi'

type ContentContextValue = {
  ready: boolean
  /** true when the content came from the live database */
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
const empty: SiteContent = { fabrics: [], faqs: [], reviews: [], meters: [] }

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SiteContent>(cached ?? empty)
  const [ready, setReady] = useState(Boolean(cached))
  const [usingLive, setUsingLive] = useState(false)

  const refresh = useCallback(async () => {
    const live = await fetchContent()
    if (live) {
      setContent(live)
      setUsingLive(true)
      writeContentCache(live)
    } else {
      // Database not connected / unreachable: keep what we have, or use the built-in catalogue.
      setContent((prev) => (prev.fabrics.length ? prev : staticContent))
      setUsingLive(false)
    }
    setReady(true)
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return (
    <ContentContext.Provider
      value={{
        ready,
        usingLive,
        ...content,
        refresh,
        getFabricById: (id) => content.fabrics.find((f) => f.id === id),
      }}
    >
      {children}
    </ContentContext.Provider>
  )
}

// eslint-disable-next-line react/only-export-components
export function useContent() {
  const ctx = useContext(ContentContext)
  if (!ctx) throw new Error('useContent must be used within ContentProvider')
  return ctx
}
