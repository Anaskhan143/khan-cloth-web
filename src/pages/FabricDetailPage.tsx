import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { FabricCard } from '../components/FabricCard'
import { FabricPhoto } from '../components/FabricPhoto'
import { WhatsAppIcon } from '../components/Icons'
import { PageMeta } from '../components/PageMeta'
import { SiteShell } from '../components/SiteShell'
import { useContent } from '../context/ContentContext'
import type { Fabric } from '../data/fabrics'
import { shop } from '../data/shop'
import { isGarment, priceUnit, stockLabel } from '../lib/fabricsUi'
import { formatMoney } from '../lib/money'
import { fabricOrderMessage, garmentOrderMessage, whatsappUrl } from '../lib/whatsapp'

/** "3.5 – 4 m" → 4: use the upper end of a guide range. */
function upperMeters(range: string) {
  const nums = range.match(/\d+(\.\d+)?/g)
  return nums?.length ? Number(nums[nums.length - 1]) : 4
}

export function FabricDetailPage() {
  const { fabricId } = useParams<{ fabricId: string }>()
  const { getFabricById, ready } = useContent()
  const fabric = fabricId ? getFabricById(fabricId) : undefined

  if (ready && !fabric) return <Navigate to="/" replace />

  return (
    <SiteShell active="fabrics">
      {fabric ? (
        // key: reset colour / metres when moving to another fabric
        <FabricView key={fabric.id} fabric={fabric} />
      ) : (
        <main className="wrap pd">
          <PageMeta title="Fabric" />
          <div className="pd-grid">
            <div className="pd-main skeleton" />
            <div className="skeleton" style={{ minHeight: 320 }} />
          </div>
        </main>
      )}
    </SiteShell>
  )
}

function FabricView({ fabric }: { fabric: Fabric }) {
  const { fabrics, meters: guide } = useContent()
  const [colorId, setColorId] = useState(fabric.colors[0]?.id ?? '')
  const [meters, setMeters] = useState(4)

  const garment = isGarment(fabric)
  const unit = priceUnit(fabric)
  const selected = fabric.colors.find((c) => c.id === colorId) ?? fabric.colors[0]
  const photo = selected?.image || fabric.image
  const total = meters * fabric.pricePerMeter

  const orderHref = whatsappUrl(
    garment
      ? garmentOrderMessage(fabric.name, fabric.category, fabric.pricePerMeter, selected?.name)
      : fabricOrderMessage(fabric.name, fabric.pricePerMeter, selected?.name, meters),
  )
  const stitchHref = `/stitching?fabric=${encodeURIComponent(fabric.id)}${
    selected ? `&colour=${encodeURIComponent(selected.name)}` : ''
  }`

  const related = fabrics
    .filter((f) => f.id !== fabric.id && isGarment(f) === garment)
    .slice(0, 4)

  const changeMeters = (next: number) =>
    setMeters(Math.min(20, Math.max(0.5, Math.round(next * 2) / 2)))

  return (
    <main className="wrap pd">
      <PageMeta
        title={fabric.name}
        description={`${fabric.name} — ${fabric.note || fabric.category}. ${formatMoney(fabric.pricePerMeter)} / ${unit}. Free delivery across Pakistan.`}
        image={photo}
      />
      <Link className="back" to="/#fabrics">
        ← All fabrics
      </Link>

      <div className="pd-grid">
        <div>
          <div className="pd-main" style={photo ? undefined : { background: selected?.swatch }}>
            {photo ? (
              <FabricPhoto
                key={photo}
                src={photo}
                alt={`${fabric.name}${selected ? ` — ${selected.name}` : ''}`}
                width={1200}
                eager
              />
            ) : (
              <span className="pd-sample">Colour sample · real photo coming soon</span>
            )}
          </div>
        </div>

        <div className="pd-info">
          <p className="tag">{fabric.category}</p>
          <h1>{fabric.name}</h1>
          <p className="pd-price">
            {formatMoney(fabric.pricePerMeter)} <span>/ {unit}</span>
          </p>
          {fabric.note ? <p className="muted">{fabric.note}</p> : null}

          {fabric.colors.length ? (
            <div className="pd-block">
              <p className="label">
                Colour: <strong>{selected?.name}</strong>
                {selected ? (
                  <span className={`stock stock-${selected.stock}`}>{stockLabel(selected.stock)}</span>
                ) : null}
              </p>
              <div className="swatches" role="radiogroup" aria-label="Colour">
                {fabric.colors.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={c.id === selected?.id}
                    aria-label={c.name}
                    title={c.name}
                    className={c.id === selected?.id ? 'is-active' : undefined}
                    style={c.image ? undefined : { background: c.swatch }}
                    onClick={() => setColorId(c.id)}
                  >
                    {c.image ? <FabricPhoto src={c.image} alt="" width={120} /> : null}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {garment ? (
            <p className="pd-block muted">
              Size: visit our F-8 shop for measurements, or share your measurements on WhatsApp.
            </p>
          ) : (
            <div className="pd-block">
              <p className="label">How many metres?</p>
              <div className="stepper">
                <button type="button" aria-label="Less" onClick={() => changeMeters(meters - 0.5)}>
                  −
                </button>
                <output aria-live="polite">{meters} m</output>
                <button type="button" aria-label="More" onClick={() => changeMeters(meters + 0.5)}>
                  +
                </button>
              </div>
              <div className="quick">
                {guide.slice(0, 3).map((g) => (
                  <button key={g.id} type="button" onClick={() => changeMeters(upperMeters(g.meters))}>
                    {g.label}: {g.meters}
                  </button>
                ))}
              </div>
              <p className="total">
                Total about <strong>{formatMoney(total)}</strong>
                <span>Free delivery · we confirm before cutting</span>
              </p>
            </div>
          )}

          <div className="pd-actions">
            <a className="btn btn-wa btn-lg" href={orderHref} target="_blank" rel="noreferrer">
              <WhatsAppIcon /> Order on WhatsApp
            </a>
            {garment ? null : (
              <Link className="btn btn-light btn-lg" to={stitchHref}>
                ✂ Buy &amp; get it stitched
              </Link>
            )}
          </div>

          <ul className="facts">
            <li>🚚 {shop.deliveryNote} — {shop.deliveryTiming.toLowerCase()}</li>
            <li>💳 {shop.payment.methods.join(', ')}</li>
            <li>✂ Cut fabric is made to order — we confirm colour &amp; metres first</li>
          </ul>

          {fabric.description ? (
            <div className="pd-block">
              <p className="label">About this fabric</p>
              <p className="muted">{fabric.description}</p>
            </div>
          ) : null}
        </div>
      </div>

      {related.length ? (
        <section className="sec sec-tight">
          <h2>You may also like</h2>
          <div className="grid">
            {related.map((f) => (
              <FabricCard key={f.id} fabric={f} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  )
}
