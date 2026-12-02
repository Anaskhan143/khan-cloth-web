import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FabricRail } from '../components/FabricRail'
import { PageMeta } from '../components/PageMeta'
import { SiteFooter } from '../components/SiteFooter'
import { SiteShell } from '../components/SiteShell'
import { useContent } from '../context/ContentContext'
import type { FabricCategory } from '../data/fabrics'
import { shop } from '../data/shop'
import { fabricCategories, filterFabrics, isCategoryOption } from '../lib/fabricsUi'
import { generalOrderMessage, whatsappUrl } from '../lib/whatsapp'

const waGeneral = whatsappUrl(generalOrderMessage())

function categoryFromParam(value: string | null): FabricCategory | 'All' {
  if (!value || !isCategoryOption(value)) return 'All'
  return value
}

export function CollectionPage() {
  const { fabrics } = useContent()
  const [params] = useSearchParams()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<FabricCategory | 'All'>(() =>
    categoryFromParam(params.get('cat')),
  )
  const deferredQuery = useDeferredValue(query)

  useEffect(() => {
    setCategory(categoryFromParam(params.get('cat')))
  }, [params])

  const filtered = useMemo(
    () => filterFabrics(fabrics, deferredQuery, category),
    [fabrics, deferredQuery, category],
  )

  const countLabel =
    filtered.length === 1 ? '1 piece' : `${filtered.length} pieces`

  return (
    <SiteShell active="collection">
      <PageMeta
        title="Collection"
        description={`Unstitched cloth, stitched shalwar kameez, waistcoats and coats from ${shop.name}. Free delivery across Pakistan.`}
      />
      <main className="collection-page">
        <header className="collection-hero">
          <p className="eyebrow">Shop</p>
          <h1>Fabrics &amp; stitched pieces</h1>
          <p className="lede">
            Tap any piece to see colours, stock and price, then order on WhatsApp.
            {shop.deliveryNote ? ` ${shop.deliveryNote}.` : ''}
          </p>
          <div className="collection-hero-actions">
            <a className="btn btn-navy" href={waGeneral} target="_blank" rel="noreferrer">
              Message us
            </a>
            <Link className="btn btn-ghost" to="/stitching">
              Get it stitched
            </Link>
          </div>
        </header>

        <div className="collection-toolbar content-wrap">
          <label className="collection-search">
            <span className="visually-hidden">Search fabrics</span>
            <input
              type="search"
              placeholder="Search by name, category, colour…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="collection-filters" role="group" aria-label="Filter by category">
            {fabricCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-chip${category === cat ? ' is-active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
          <p className="collection-count">{countLabel}</p>
        </div>

        {filtered.length ? (
          <FabricRail items={filtered} />
        ) : (
          <p className="collection-empty">Nothing found. Try another word, or message us — we may have it in the shop.</p>
        )}

        <div className="collection-page-foot">
          <SiteFooter />
        </div>
      </main>
    </SiteShell>
  )
}
