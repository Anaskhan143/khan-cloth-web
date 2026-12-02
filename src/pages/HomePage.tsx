import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FabricCard } from '../components/FabricCard'
import { FabricPhoto } from '../components/FabricPhoto'
import { FaqSection } from '../components/FaqSection'
import { WhatsAppIcon } from '../components/Icons'
import { MapEmbed } from '../components/MapEmbed'
import { PageMeta } from '../components/PageMeta'
import { ReviewsSection } from '../components/ReviewsSection'
import { SiteShell } from '../components/SiteShell'
import { useContent } from '../context/ContentContext'
import type { FabricCategory } from '../data/fabrics'
import { shop } from '../data/shop'
import { fabricCategories, filterFabrics } from '../lib/fabricsUi'
import { generalOrderMessage, whatsappUrl } from '../lib/whatsapp'

const waGeneral = whatsappUrl(generalOrderMessage())

export function HomePage() {
  const { fabrics, meters, ready } = useContent()
  const [category, setCategory] = useState<FabricCategory | 'All'>('All')
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)

  // Only show filter chips for categories that actually have items.
  const categories = useMemo(
    () =>
      fabricCategories.filter(
        (cat) => cat === 'All' || fabrics.some((f) => f.category === cat),
      ),
    [fabrics],
  )
  const shown = useMemo(
    () => filterFabrics(fabrics, deferredQuery, category),
    [fabrics, deferredQuery, category],
  )
  const heroTiles = fabrics.slice(0, 4)

  return (
    <SiteShell active="home">
      <PageMeta />
      <main>
        {/* Hero */}
        <section className="hero">
          <div className="wrap hero-in">
            <div className="hero-copy">
              <p className="tag">F-8 Markaz, Islamabad</p>
              <h1>
                Quality fabric.
                <br />
                <em>Stitched to your size.</em>
              </h1>
              <p className="hero-lede">
                Buy fabric by the metre, or get your shalwar kameez, kurta, waistcoat or coat
                stitched. Order on WhatsApp — we deliver free all over Pakistan.
              </p>
              <div className="btn-row">
                <a className="btn btn-primary" href="#fabrics">
                  Shop fabrics
                </a>
                <Link className="btn btn-light" to="/stitching">
                  Get it stitched
                </Link>
              </div>
              <ul className="ticks">
                <li>Free delivery all over Pakistan</li>
                <li>No account needed — order on WhatsApp</li>
                <li>Colour &amp; metres confirmed before we cut</li>
              </ul>
            </div>

            <div className="hero-tiles" aria-hidden>
              {heroTiles.map((f, i) => {
                const face = f.colors[0]
                const photo = face?.image || f.image
                return (
                  <div
                    key={f.id}
                    className={`hero-tile t${i}`}
                    style={photo ? undefined : { background: face?.swatch }}
                  >
                    {photo ? <FabricPhoto src={photo} alt="" width={500} eager /> : null}
                    <span>{f.name}</span>
                  </div>
                )
              })}
              <div className="hero-badge">
                <strong>Free</strong> delivery
                <br />
                all over Pakistan
              </div>
            </div>
          </div>
        </section>

        {/* Fabrics */}
        <section id="fabrics" className="sec">
          <div className="wrap">
            <div className="sec-head">
              <div>
                <h2>Our fabrics</h2>
                <p className="muted">Tap any fabric to see colours, price and order on WhatsApp.</p>
              </div>
              <label className="search">
                <span className="visually-hidden">Search fabrics</span>
                <input
                  type="search"
                  placeholder="Search e.g. boski, white…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
            </div>

            <div className="chips" role="group" aria-label="Filter by type">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`chip${category === cat ? ' is-active' : ''}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            {!ready && !fabrics.length ? (
              <div className="grid">
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="card skeleton" />
                ))}
              </div>
            ) : shown.length ? (
              <div className="grid">
                {shown.map((f, i) => (
                  <FabricCard key={f.id} fabric={f} eager={i < 4} />
                ))}
              </div>
            ) : (
              <div className="empty">
                <p>Nothing found for that search.</p>
                <a className="btn btn-wa" href={waGeneral} target="_blank" rel="noreferrer">
                  <WhatsAppIcon /> Ask us on WhatsApp
                </a>
              </div>
            )}
          </div>
        </section>

        {/* Stitching */}
        <section className="sec sec-tight">
          <div className="wrap">
            <div className="band">
              <div>
                <p className="tag tag-light">Silai · Stitching</p>
                <h2>We stitch it to your size.</h2>
                <p>
                  Bring your own cloth or pick ours. Visit us for measurements, send a suit that
                  fits you, or type your sizes — we stitch and deliver.
                </p>
              </div>
              <Link className="btn btn-gold" to="/stitching">
                Start a stitching order
              </Link>
            </div>
          </div>
        </section>

        {/* How to order */}
        <section id="order" className="sec">
          <div className="wrap">
            <h2 className="center">How to order</h2>
            <ol className="steps">
              <li>
                <span>1</span>
                <h3>Choose</h3>
                <p>Pick a fabric and colour, or fill the stitching form.</p>
              </li>
              <li>
                <span>2</span>
                <h3>Send on WhatsApp</h3>
                <p>Your order opens in WhatsApp. We confirm stock, price and total.</p>
              </li>
              <li>
                <span>3</span>
                <h3>Receive</h3>
                <p>
                  {shop.deliveryNote}. {shop.deliveryTiming}. Pay by{' '}
                  {shop.payment.methods.join(', ')}.
                </p>
              </li>
            </ol>
          </div>
        </section>

        {/* Metres guide */}
        <section id="meters" className="sec sec-alt">
          <div className="wrap split">
            <div>
              <h2>How many metres do I need?</h2>
              <p className="muted">
                A quick guide for men's suits. Not sure? Ask us — we confirm before cutting.
              </p>
            </div>
            <table className="table">
              <tbody>
                {meters.map((m) => (
                  <tr key={m.id}>
                    <th scope="row">
                      {m.label}
                      <small>{m.note}</small>
                    </th>
                    <td>{m.meters}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <ReviewsSection />
        <FaqSection />

        {/* Visit */}
        <section id="visit" className="sec">
          <div className="wrap split">
            <div className="visit-card">
              <h2>Visit our shop</h2>
              <dl>
                <dt>Address</dt>
                <dd>{shop.address}</dd>
                <dt>Timings</dt>
                <dd>
                  {shop.hours.weekdays}
                  <br />
                  {shop.hours.sunday}
                </dd>
                <dt>WhatsApp</dt>
                <dd>{shop.whatsappDisplay}</dd>
              </dl>
              <div className="btn-row">
                <a className="btn btn-primary" href={shop.mapsUrl} target="_blank" rel="noreferrer">
                  Get directions
                </a>
                <a className="btn btn-wa" href={waGeneral} target="_blank" rel="noreferrer">
                  <WhatsAppIcon /> Message us
                </a>
              </div>
            </div>
            <MapEmbed />
          </div>
        </section>
      </main>
    </SiteShell>
  )
}
