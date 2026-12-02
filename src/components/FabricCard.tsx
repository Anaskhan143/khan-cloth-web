import { Link } from 'react-router-dom'
import type { Fabric } from '../data/fabrics'
import { isGarment, priceUnit } from '../lib/fabricsUi'
import { formatMoney } from '../lib/money'
import { FabricPhoto } from './FabricPhoto'

export function FabricCard({ fabric, eager = false }: { fabric: Fabric; eager?: boolean }) {
  const face = fabric.colors[0]
  const photo = face?.image || fabric.image
  const allLow = fabric.colors.length > 0 && fabric.colors.every((c) => c.stock !== 'in_stock')

  return (
    <Link className="card" to={`/collection/${fabric.id}`}>
      <div className="card-img" style={photo ? undefined : { background: face?.swatch }}>
        {photo ? (
          <FabricPhoto src={photo} alt={fabric.name} width={600} eager={eager} />
        ) : null}
        {isGarment(fabric) ? <span className="badge">Stitched</span> : null}
        {allLow ? <span className="badge badge-warn">Few left</span> : null}
      </div>
      <div className="card-body">
        <h3>{fabric.name}</h3>
        <p className="card-note">{fabric.note || fabric.category}</p>
        <p className="card-price">
          {formatMoney(fabric.pricePerMeter)}
          <span> / {priceUnit(fabric)}</span>
        </p>
        <div className="dots" aria-label={`${fabric.colors.length} colours`}>
          {fabric.colors.slice(0, 6).map((c) => (
            <span key={c.id} style={{ background: c.swatch }} title={c.name} />
          ))}
          {fabric.colors.length > 6 ? <em>+{fabric.colors.length - 6}</em> : null}
        </div>
      </div>
    </Link>
  )
}
