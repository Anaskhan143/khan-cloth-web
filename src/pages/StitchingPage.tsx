import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageMeta } from '../components/PageMeta'
import { SiteFooter } from '../components/SiteFooter'
import { SiteShell } from '../components/SiteShell'
import { useContent } from '../context/ContentContext'
import { shop } from '../data/shop'
import {
  garmentOptions,
  measurementFields,
  measuringTips,
  sizingOptions,
  type MeasurementKey,
  type SizingId,
} from '../data/stitching'
import { isGarment } from '../lib/fabricsUi'
import { stitchingOrderMessage, whatsappUrl } from '../lib/whatsapp'

const SAVED_KEY = 'khan-cloth:measurements'
const OWN_CLOTH = '__own__'
const HELP_PICK = '__help__'

type Saved = { name: string; city: string; values: Partial<Record<MeasurementKey, string>> }

function loadSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(SAVED_KEY)
    return raw ? (JSON.parse(raw) as Saved) : null
  } catch {
    return null
  }
}

export function StitchingPage() {
  const { fabrics } = useContent()
  const [params] = useSearchParams()
  const cloths = useMemo(() => fabrics.filter((f) => !isGarment(f)), [fabrics])

  const [saved] = useState(loadSaved)
  const [garmentId, setGarmentId] = useState(garmentOptions[0].id)
  const [cloth, setCloth] = useState(params.get('fabric') ?? HELP_PICK)
  const [colour, setColour] = useState(params.get('colour') ?? '')
  const [sizing, setSizing] = useState<SizingId>(saved ? 'enter' : 'visit')
  const [values, setValues] = useState<Partial<Record<MeasurementKey, string>>>(
    saved?.values ?? {},
  )
  const [notes, setNotes] = useState('')
  const [name, setName] = useState(saved?.name ?? '')
  const [city, setCity] = useState(saved?.city ?? '')
  const [remember, setRemember] = useState(Boolean(saved))

  const garment = garmentOptions.find((g) => g.id === garmentId) ?? garmentOptions[0]
  const fields = measurementFields.filter((f) => garment.fields.includes(f.key))
  const selectedCloth = cloths.find((c) => c.id === cloth)

  const clothText =
    cloth === OWN_CLOTH
      ? 'I have my own cloth'
      : selectedCloth
        ? `${selectedCloth.name}${colour ? ` — ${colour}` : ''} (from your shop)`
        : 'Please help me choose'

  const sizingText = sizingOptions.find((s) => s.id === sizing)?.label ?? ''

  const message = stitchingOrderMessage({
    garment: garment.label,
    cloth: clothText,
    sizing: sizingText,
    measurements:
      sizing === 'enter'
        ? fields.map((f) => ({ label: f.label, value: values[f.key] ?? '' }))
        : [],
    notes,
    name,
    city,
  })

  function handleSend() {
    try {
      if (remember) {
        localStorage.setItem(SAVED_KEY, JSON.stringify({ name, city, values } satisfies Saved))
      } else {
        localStorage.removeItem(SAVED_KEY)
      }
    } catch {
      /* storage blocked — ignore */
    }
  }

  return (
    <SiteShell active="stitching">
      <PageMeta
        title="Stitching"
        description="Shalwar kameez, kurta, waistcoat and coat stitching from F-8 Markaz, Islamabad. Bring your cloth or pick ours. Free delivery all over Pakistan."
      />
      <main className="stitch-page">
        <header className="collection-hero">
          <p className="eyebrow">Silai · Stitching</p>
          <h1>Get it stitched to your size.</h1>
          <p className="lede">
            Fill this short form and send it on WhatsApp. We confirm the price and ready date, then
            stitch and deliver. {shop.deliveryNote}.
          </p>
        </header>

        <div className="stitch-layout content-wrap">
          <form
            className="stitch-form"
            onSubmit={(e) => e.preventDefault()}
            aria-label="Stitching order"
          >
            <fieldset className="stitch-step">
              <legend>
                <span className="stitch-num">1</span> What should we stitch?
              </legend>
              <div className="stitch-options">
                {garmentOptions.map((g) => (
                  <label key={g.id} className={`stitch-option${g.id === garmentId ? ' is-active' : ''}`}>
                    <input
                      type="radio"
                      name="garment"
                      value={g.id}
                      checked={g.id === garmentId}
                      onChange={() => setGarmentId(g.id)}
                    />
                    <strong>{g.label}</strong>
                    <span>{g.note}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="stitch-step">
              <legend>
                <span className="stitch-num">2</span> Which cloth?
              </legend>
              <label className="stitch-field">
                <span className="visually-hidden">Cloth</span>
                <select
                  value={cloth}
                  onChange={(e) => {
                    setCloth(e.target.value)
                    setColour('')
                  }}
                >
                  <option value={HELP_PICK}>Help me choose a cloth</option>
                  <option value={OWN_CLOTH}>I have my own cloth</option>
                  {cloths.length ? (
                    <optgroup label="From our shop">
                      {cloths.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} — Rs {c.pricePerMeter.toLocaleString('en-PK')}/m
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                </select>
              </label>
              {selectedCloth && selectedCloth.colors.length ? (
                <label className="stitch-field">
                  <span className="stitch-label">Colour</span>
                  <select value={colour} onChange={(e) => setColour(e.target.value)}>
                    <option value="">Not decided yet</option>
                    {selectedCloth.colors.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {cloth === HELP_PICK ? (
                <p className="stitch-help">
                  Not sure? <Link to="/collection">Browse our fabrics</Link> or just send the form —
                  we will suggest options on WhatsApp.
                </p>
              ) : null}
            </fieldset>

            <fieldset className="stitch-step">
              <legend>
                <span className="stitch-num">3</span> How should we get your size?
              </legend>
              <div className="stitch-options stitch-options-col">
                {sizingOptions.map((s) => (
                  <label key={s.id} className={`stitch-option${s.id === sizing ? ' is-active' : ''}`}>
                    <input
                      type="radio"
                      name="sizing"
                      value={s.id}
                      checked={s.id === sizing}
                      onChange={() => setSizing(s.id)}
                    />
                    <strong>{s.label}</strong>
                    <span>{s.note}</span>
                  </label>
                ))}
              </div>

              {sizing === 'enter' ? (
                <div className="stitch-measure">
                  {saved ? (
                    <p className="stitch-help">Your saved measurements are filled in. Check and send.</p>
                  ) : null}
                  <div className="stitch-grid">
                    {fields.map((f) => (
                      <label key={f.key} className="stitch-field">
                        <span className="stitch-label">{f.label}</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="inches"
                          value={values[f.key] ?? ''}
                          onChange={(e) =>
                            setValues((prev) => ({ ...prev, [f.key]: e.target.value }))
                          }
                        />
                        <span className="stitch-hint">{f.hint}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}
            </fieldset>

            <fieldset className="stitch-step">
              <legend>
                <span className="stitch-num">4</span> Last details
              </legend>
              <label className="stitch-field">
                <span className="stitch-label">Style notes (optional)</span>
                <textarea
                  rows={3}
                  placeholder="e.g. ban collar, plain cuffs, side pockets, slim fit"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </label>
              <div className="stitch-grid">
                <label className="stitch-field">
                  <span className="stitch-label">Your name (optional)</span>
                  <input
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label className="stitch-field">
                  <span className="stitch-label">City</span>
                  <input
                    type="text"
                    autoComplete="address-level2"
                    placeholder="e.g. Islamabad"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </label>
              </div>
              <label className="stitch-check">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                Remember my measurements on this phone for next time
              </label>
            </fieldset>

            <div className="stitch-send">
              <a
                className="btn btn-navy"
                href={whatsappUrl(message)}
                target="_blank"
                rel="noreferrer"
                onClick={handleSend}
              >
                Send on WhatsApp
              </a>
              <p className="detail-hint">
                Nothing is charged here. We reply on WhatsApp with the price and ready date.
              </p>
            </div>
          </form>

          <aside className="stitch-aside" aria-label="How to measure">
            <p className="eyebrow">How to measure</p>
            <ul>
              {measuringTips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
            <p className="eyebrow">Visit us</p>
            <p>{shop.address}</p>
            <p className="stitch-muted">{shop.hours.weekdays}</p>
            <a className="text-link" href={shop.mapsUrl} target="_blank" rel="noreferrer">
              Get directions
            </a>
          </aside>
        </div>

        <div className="collection-page-foot">
          <SiteFooter />
        </div>
      </main>
    </SiteShell>
  )
}
