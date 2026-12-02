import { Link } from 'react-router-dom'
import type { Fabric } from '../data/fabrics'
import { fabricImageSrc } from '../lib/images'
import { isGarment, priceUnit } from '../lib/fabricsUi'
import { formatMoney } from '../lib/money'
import { FabricPhoto } from './FabricPhoto'

type FabricRailProps = {
  items: Fabric[]
  indexOffset?: number
}

function prefetchDetailImage(url?: string) {
  if (!url) return
  const src = fabricImageSrc(url, 1400)
  if (!src) return
  const img = new Image()
  img.decoding = 'async'
  img.src = src
}

export function FabricRail({ items, indexOffset = 0 }: FabricRailProps) {
  return (
    <ul className="fabric-rail">
      {items.map((fabric, i) => {
        const reverse = i % 2 === 1
        const displayIndex = indexOffset + i + 1
        const face = fabric.colors[0]
        const faceImage = face?.image || fabric.image
        return (
          <li
            key={fabric.id}
            className={`fabric-row${reverse ? ' reverse' : ''}`}
            style={{ ['--i' as string]: i }}
          >
            <Link
              className="fabric-link"
              to={`/collection/${fabric.id}`}
              onPointerEnter={() => prefetchDetailImage(faceImage)}
              onFocus={() => prefetchDetailImage(faceImage)}
            >
              <div
                className="fabric-face"
                style={faceImage ? undefined : { background: face?.swatch }}
                aria-hidden={!faceImage}
              >
                {faceImage ? (
                  <FabricPhoto
                    src={faceImage}
                    alt={`${fabric.name}${face?.name ? ` — ${face.name}` : ''}`}
                    width={900}
                    eager={i < 2}
                    className="fabric-face-img"
                  />
                ) : null}
                <span className="fabric-grain" />
                <span className="fabric-kind">
                  {isGarment(fabric) ? 'Stitched' : 'Unstitched'}
                </span>
                <span className="fabric-index">{String(displayIndex).padStart(2, '0')}</span>
              </div>
              <div className="fabric-copy">
                <h3>{fabric.name}</h3>
                <p className="fabric-price">
                  {formatMoney(fabric.pricePerMeter)} / {priceUnit(fabric)}
                </p>
                <p className="fabric-note">{fabric.note}</p>
                <div className="fabric-color-dots" aria-label={`${fabric.colors.length} colours`}>
                  {fabric.colors.slice(0, 5).map((c) => (
                    <span
                      key={c.id}
                      className="fabric-color-dot"
                      style={{ background: c.swatch }}
                      title={c.name}
                    />
                  ))}
                  {fabric.colors.length > 5 ? (
                    <span className="fabric-color-more">+{fabric.colors.length - 5}</span>
                  ) : null}
                </div>
                <span className="fabric-cta">View details</span>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
