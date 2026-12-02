import { Link } from 'react-router-dom'
import { FabricRail } from '../components/FabricRail'
import { FaqSection } from '../components/FaqSection'
import { PageMeta } from '../components/PageMeta'
import { MetersGuide } from '../components/MetersGuide'
import { ReviewsSection } from '../components/ReviewsSection'
import { SiteFooter } from '../components/SiteFooter'
import { SiteShell } from '../components/SiteShell'
import { TrustStrip } from '../components/TrustStrip'
import { shop } from '../data/shop'
import { useContent } from '../context/ContentContext'
import { isGarment } from '../lib/fabricsUi'
import { generalOrderMessage, whatsappUrl } from '../lib/whatsapp'

/** How many fabrics to show on the home page before linking to the full collection. */
export const HOME_FABRIC_PREVIEW = 5

const waGeneral = whatsappUrl(generalOrderMessage())

export function HomePage() {
  const { fabrics } = useContent()
  const cloth = fabrics.filter((item) => !isGarment(item))
  const tailored = fabrics.filter((item) => isGarment(item))
  const previewFabrics = cloth.slice(0, HOME_FABRIC_PREVIEW)
  const previewTailored = tailored.slice(0, 4)

  return (
    <SiteShell active="home">
      <PageMeta />
      <main id="top">
        {/* 1. Brand */}
        <section className="hero">
          <div className="hero-plane" aria-hidden>
            <div className="hero-drape" />
            <div className="hero-sheen" />
          </div>

          <div className="hero-content">
            <img
              src="/logo.png?v=6"
              alt={shop.name}
              className="hero-logo"
              width={220}
              height={88}
              fetchPriority="high"
              decoding="async"
            />
            <h1 className="hero-title">
              {shop.tagline.split(' | ').map((part, i, arr) => (
                <span key={part}>
                  {part}
                  {i < arr.length - 1 ? <span className="hero-pipe"> | </span> : null}
                </span>
              ))}
            </h1>
            <p className="hero-lede">
              Quality cloth from F-8 Markaz, Islamabad — buy by the metre or get it stitched to your size. Free delivery all over Pakistan.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-navy" to="/collection">
                Shop fabrics
              </Link>
              <Link className="btn btn-ghost" to="/stitching">
                Get it stitched
              </Link>
            </div>
          </div>
        </section>

        <section className="worlds" aria-label="Shop by type">
          <Link className="world-card" to="/collection">
            <span className="world-kicker">Unstitched</span>
            <strong>Fabric by the metre</strong>
            <span>Wash &amp; wear, boski, lawn, winter.</span>
          </Link>
          <Link className="world-card" to="/stitching">
            <span className="world-kicker">Stitching</span>
            <strong>Silai to your size</strong>
            <span>Your cloth or ours — we stitch &amp; deliver.</span>
          </Link>
          <Link className="world-card" to="/collection?cat=Waistcoat">
            <span className="world-kicker">Ready</span>
            <strong>Waistcoat</strong>
            <span>Smart over any kameez.</span>
          </Link>
          <Link className="world-card" to="/collection?cat=Coat">
            <span className="world-kicker">Winter</span>
            <strong>Coat</strong>
            <span>Coats &amp; prince coats.</span>
          </Link>
        </section>

        {/* 2. Product first */}
        <section id="collection" className="section collection">
          <div className="section-intro">
            <p className="eyebrow">Unstitched</p>
            <h2>Our fabrics</h2>
            <p className="lede">
              Tap any fabric to see colours, stock and price, then order on WhatsApp.
            </p>
          </div>

          <FabricRail items={previewFabrics} />

          <div className="collection-more">
            <Link className="btn btn-navy" to="/collection">
              See all fabrics
            </Link>
          </div>
        </section>

        {/* 3. How to buy */}
        <section id="order" className="section order">
          <div className="section-intro centered">
            <p className="eyebrow">How it works</p>
            <h2>How to order</h2>
          </div>
          <ol className="path">
            <li>
              <span className="path-num">01</span>
              <span className="path-label">Select</span>
              <p>Pick a fabric &amp; colour, or fill the stitching form.</p>
            </li>
            <li>
              <span className="path-num">02</span>
              <span className="path-label">Confirm</span>
              <p>Your order opens in WhatsApp. We confirm stock, price &amp; total.</p>
            </li>
            <li>
              <span className="path-num">03</span>
              <span className="path-label">Receive</span>
              <p>
                {shop.deliveryNote}. {shop.deliveryTiming}.
              </p>
            </li>
          </ol>
        </section>

        {/* 4. Buying help */}
        <MetersGuide />

        {/* 5. Stitching differentiator */}
        {previewTailored.length ? (
          <section id="tailored" className="section tailored">
            <div className="section-intro">
              <p className="eyebrow">Ready to order</p>
              <h2>Stitched pieces</h2>
              <p className="lede">
                Shalwar kameez, waistcoat and coat — stitched in F-8 to your size.
              </p>
            </div>
            <FabricRail items={previewTailored} indexOffset={previewFabrics.length} />
            <div className="collection-more">
              <Link className="btn btn-navy" to="/collection?cat=Shalwar%20Kameez">
                See stitched pieces
              </Link>
            </div>
          </section>
        ) : null}

        <section id="atelier" className="atelier">
          <div className="atelier-veil" aria-hidden />
          <div className="atelier-frame" aria-hidden />
          <div className="atelier-inner">
            <p className="eyebrow on-dark">Stitching</p>
            <h2>We stitch it to your size.</h2>
            <p>
              Visit us in F-8 for measurements, send a suit that fits you, or type your sizes —
              we stitch and deliver anywhere in Pakistan.
            </p>
            <Link className="btn btn-gold" to="/stitching">
              Start a stitching order
            </Link>
          </div>
        </section>

        {/* 6. Social proof */}
        <ReviewsSection />

        {/* 7. Trust after reviews */}
        <TrustStrip />

        {/* 8. Objections */}
        <FaqSection />

        {/* 9. Place + close */}
        <section id="visit" className="visit">
          <div className="visit-stage">
            <div className="visit-lead">
              <p className="eyebrow">Visit</p>
              <h2>
                Visit
                <em> our shop.</em>
              </h2>
              <p className="visit-lede">
                Step into our F-8 Markaz shop — or order from anywhere in Pakistan with free
                delivery.
              </p>
              <div className="visit-actions">
                <a className="btn btn-navy" href={waGeneral} target="_blank" rel="noreferrer">
                  WhatsApp us
                </a>
                <a className="btn btn-ghost" href={shop.mapsUrl} target="_blank" rel="noreferrer">
                  Open maps
                </a>
              </div>
            </div>

            <aside className="visit-panel" aria-label="Shop details">
              <div className="visit-panel-glow" aria-hidden />
              <div className="visit-block">
                <p className="visit-label">Address</p>
                <p className="visit-value">{shop.address}</p>
                <a className="text-link on-dark" href={shop.mapsUrl} target="_blank" rel="noreferrer">
                  Get directions
                </a>
              </div>
              <div className="visit-block">
                <p className="visit-label">Hours</p>
                <p className="visit-value">{shop.hours.weekdays}</p>
                <p className="visit-value soft">{shop.hours.sunday}</p>
              </div>
              <div className="visit-block">
                <p className="visit-label">WhatsApp</p>
                <a className="visit-phone" href={waGeneral} target="_blank" rel="noreferrer">
                  {shop.whatsappDisplay}
                </a>
              </div>
              <div className="visit-block last">
                <p className="visit-label">Social</p>
                <div className="socials">
                  <a href={shop.social.instagram} target="_blank" rel="noreferrer">
                    Instagram
                  </a>
                  <a href={shop.social.facebook} target="_blank" rel="noreferrer">
                    Facebook
                  </a>
                  <a href={shop.social.tiktok} target="_blank" rel="noreferrer">
                    TikTok
                  </a>
                </div>
              </div>
            </aside>
          </div>

          <SiteFooter />
        </section>
      </main>
    </SiteShell>
  )
}
