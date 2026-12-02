import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { FabricPhoto } from '../components/FabricPhoto'
import { PageMeta } from '../components/PageMeta'
import { SiteFooter } from '../components/SiteFooter'
import { SiteShell } from '../components/SiteShell'
import { useContent } from '../context/ContentContext'
import { shop } from '../data/shop'
import { formatMoney } from '../lib/money'
import { fabricImageSrc } from '../lib/images'
import { isGarment, priceUnit, stockLabel } from '../lib/fabricsUi'
import { fabricOrderMessage, garmentOrderMessage, whatsappUrl } from '../lib/whatsapp'

/** "3.5 – 4 m" → "4": use the upper end of a guide range. */
function suggestedMeters(range: string) {
  const nums = range.match(/\d+(\.\d+)?/g)
  return nums?.length ? nums[nums.length - 1] : '4'
}

function prefetchImage(url?: string) {
  if (!url) return
  const src = fabricImageSrc(url, 1400)
  if (!src) return
  const img = new Image()
  img.decoding = 'async'
  img.src = src
}

export function FabricDetailPage() {
  const { fabricId } = useParams<{ fabricId: string }>()
  const { getFabricById, meters, ready } = useContent()
  const fabric = fabricId ? getFabricById(fabricId) : undefined
  const [colorId, setColorId] = useState(fabric?.colors[0]?.id ?? '')
  const [metersValue, setMeters] = useState('4')
  const metersGuide = meters

  useEffect(() => {
    setColorId(fabric?.colors[0]?.id ?? '')
    setMeters('4')
  }, [fabric?.id, fabric?.colors])

  useEffect(() => {
    fabric?.colors.forEach((color) => prefetchImage(color.image))
    prefetchImage(fabric?.image)
  }, [fabric])

  if (ready && !fabric) {
    return <Navigate to="/collection" replace />
  }

  if (!fabric) {
    return (
      <SiteShell active="collection">
        <PageMeta title="Fabric" />
        <main className="detail-page">
          <div className="detail-stage">
            <div className="detail-cloth skeleton-block" />
            <div className="detail-panel">
              <div className="skeleton-line wide" />
              <div className="skeleton-line" />
              <div className="skeleton-line short" />
            </div>
          </div>
        </main>
      </SiteShell>
    )
  }

  const selected = fabric.colors.find((c) => c.id === colorId) ?? fabric.colors[0]
  const parsedMeters = Number.parseFloat(metersValue)
  const metersNumber = parsedMeters > 0 && parsedMeters <= 50 ? parsedMeters : undefined
  const stitchHref = `/stitching?fabric=${encodeURIComponent(fabric.id)}${
    selected ? `&colour=${encodeURIComponent(selected.name)}` : ''
  }`
  const garment = isGarment(fabric)
  const unit = priceUnit(fabric)
  const orderHref = whatsappUrl(
    garment
      ? garmentOrderMessage(
          fabric.name,
          fabric.category,
          fabric.pricePerMeter,
          selected?.name,
        )
      : fabricOrderMessage(fabric.name, fabric.pricePerMeter, selected?.name, metersNumber),
  )
  const orderLabel = garment
    ? `Order ${selected?.name ?? fabric.name}`
    : selected?.name
      ? `Order ${selected.name} · ${metersValue}m`
      : 'Order on WhatsApp'
  const heroImage = selected?.image || fabric.image

  return (
    <SiteShell active="collection">
      <PageMeta
        title={fabric.name}
        description={`${fabric.name} — ${fabric.note || fabric.category}. ${formatMoney(fabric.pricePerMeter)} / ${unit}. Free delivery across Pakistan.`}
        image={heroImage}
      />
      <main className="detail-page">
        <div className="detail-stage">
          <div
            className="detail-cloth"
            style={heroImage ? undefined : { background: selected?.swatch }}
            key={selected?.id}
          >
            {heroImage ? (
              <FabricPhoto
                src={heroImage}
                alt={`${fabric.name} — ${selected?.name ?? 'colour sample'}`}
                width={1400}
                eager
                className="detail-cloth-img"
              />
            ) : (
              <span className="detail-photo-badge">Sample swatch · real photo soon</span>
            )}
            <span className="detail-cloth-grain" />
            <span className="detail-cloth-sheen" />
          </div>

          <div className="detail-panel">
            <Link className="detail-back" to="/collection">
              ← Collection
            </Link>

            <p className="eyebrow">{fabric.category}</p>
            <h1 className="detail-title">{fabric.name}</h1>
            <p className="detail-price">
              {formatMoney(fabric.pricePerMeter)} / {unit}
            </p>
            <p className="detail-note">{fabric.note}</p>
            <p className="detail-desc">{fabric.description}</p>

            <div className="detail-colors">
              <div className="detail-colors-head">
                <p className="visit-label">Colours</p>
                <p className="detail-color-active">
                  {selected?.name}
                  {selected ? (
                    <span className={`stock-pill stock-${selected.stock}`}>
                      {stockLabel(selected.stock)}
                    </span>
                  ) : null}
                </p>
              </div>

              <ul className="detail-color-list" role="listbox" aria-label="Available colours">
                {fabric.colors.map((color) => {
                  const active = color.id === selected?.id
                  return (
                    <li key={color.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={active}
                        className={`detail-color-chip${active ? ' is-active' : ''}`}
                        onClick={() => setColorId(color.id)}
                        onPointerEnter={() => prefetchImage(color.image)}
                        onFocus={() => prefetchImage(color.image)}
                      >
                        <span
                          className="detail-color-swatch"
                          style={color.image ? undefined : { background: color.swatch }}
                          aria-hidden
                        >
                          {color.image ? (
                            <FabricPhoto
                              src={color.image}
                              alt=""
                              width={160}
                              className="detail-color-swatch-img"
                            />
                          ) : null}
                          <span className="fabric-grain" />
                        </span>
                        <span className="detail-color-meta">
                          <span className="detail-color-name">{color.name}</span>
                          <span className={`stock-text stock-${color.stock}`}>
                            {stockLabel(color.stock)}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>

            {garment ? (
            <p className="detail-hint">
              Made to measure in F-8 — share size on WhatsApp, or visit for a fitting.
            </p>
            ) : (
            <div className="detail-meters">
              <label htmlFor="meters-input" className="visit-label">
                How many meters?
              </label>
              <div className="detail-meters-row">
                <input
                  id="meters-input"
                  type="number"
                  min={1}
                  max={20}
                  step={0.5}
                  value={metersValue}
                  onChange={(e) => setMeters(e.target.value)}
                />
                <div className="detail-meters-hints">
                  {metersGuide.slice(0, 2).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      className="meters-hint"
                      onClick={() => setMeters(suggestedMeters(g.meters))}
                    >
                      {g.label}: {g.meters}
                    </button>
                  ))}
                </div>
              </div>
              {metersNumber ? (
                <p className="detail-estimate">
                  Estimated total: <strong>{formatMoney(metersNumber * fabric.pricePerMeter)}</strong>
                  <span>
                    {metersNumber} m × {formatMoney(fabric.pricePerMeter)} · free delivery · we
                    confirm before cutting
                  </span>
                </p>
              ) : null}
            </div>
            )}

            <div className="detail-actions">
              <a className="btn btn-navy" href={orderHref} target="_blank" rel="noreferrer">
                {orderLabel}
              </a>
              <Link className="btn btn-ghost" to="/collection">
                More fabrics
              </Link>
            </div>

            {garment ? null : (
              <Link className="detail-stitch-link" to={stitchHref}>
                Want this stitched too? Start a stitching order →
              </Link>
            )}

            <p className="detail-hint">
              {shop.payment.note} {shop.deliveryTiming}.
            </p>
          </div>
        </div>

        <div className="collection-page-foot">
          <SiteFooter />
        </div>
      </main>
    </SiteShell>
  )
}
