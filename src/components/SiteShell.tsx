import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { shop } from '../data/shop'
import { generalOrderMessage, whatsappUrl } from '../lib/whatsapp'
import { WhatsAppIcon } from './Icons'

type SiteShellProps = {
  children: ReactNode
  active?: 'home' | 'fabrics' | 'stitching'
}

const waGeneral = whatsappUrl(generalOrderMessage())

export function SiteShell({ children, active = 'home' }: SiteShellProps) {
  return (
    <div className="site">
      <header className="hdr">
        <div className="wrap hdr-in">
          <Link to="/" className="logo" aria-label={`${shop.name} — home`}>
            <span className="logo-main">Khan</span>
            <span className="logo-sub">Cloth &amp; Tailoring</span>
          </Link>

          <nav className="hdr-nav" aria-label="Main">
            <Link to="/#fabrics" className={active === 'fabrics' ? 'is-active' : undefined}>
              Fabrics
            </Link>
            <Link to="/stitching" className={active === 'stitching' ? 'is-active' : undefined}>
              Stitching
            </Link>
            <Link to="/#order">How to order</Link>
            <Link to="/#visit">Visit shop</Link>
          </nav>

          <a className="btn btn-wa btn-sm" href={waGeneral} target="_blank" rel="noreferrer">
            <WhatsAppIcon />
            <span>WhatsApp</span>
          </a>
        </div>
      </header>

      {children}

      <footer className="ftr">
        <div className="wrap ftr-in">
          <div>
            <p className="ftr-brand">{shop.name}</p>
            <p>{shop.address}</p>
            <p>{shop.hours.weekdays}</p>
            <p>{shop.hours.sunday}</p>
          </div>
          <div className="ftr-links">
            <Link to="/#fabrics">Fabrics</Link>
            <Link to="/stitching">Stitching</Link>
            <Link to="/#faq">Questions</Link>
            <a href={shop.mapsUrl} target="_blank" rel="noreferrer">
              Directions
            </a>
          </div>
          <div className="ftr-links">
            <a href={shop.social.instagram} target="_blank" rel="noreferrer">
              Instagram
            </a>
            <a href={shop.social.facebook} target="_blank" rel="noreferrer">
              Facebook
            </a>
            <a href={shop.social.tiktok} target="_blank" rel="noreferrer">
              TikTok
            </a>
            <a href={waGeneral} target="_blank" rel="noreferrer">
              {shop.whatsappDisplay}
            </a>
          </div>
        </div>
        <p className="wrap ftr-copy">
          © {new Date().getFullYear()} {shop.name} · {shop.deliveryNote}
        </p>
      </footer>

      {/* Phone: always-visible bottom bar */}
      <nav className="tabbar" aria-label="Quick actions">
        <Link to="/#fabrics" className={active === 'fabrics' ? 'is-active' : undefined}>
          <span aria-hidden>▦</span>
          Fabrics
        </Link>
        <Link to="/stitching" className={active === 'stitching' ? 'is-active' : undefined}>
          <span aria-hidden>✂</span>
          Stitching
        </Link>
        <a href={waGeneral} target="_blank" rel="noreferrer" className="tabbar-wa">
          <WhatsAppIcon />
          WhatsApp
        </a>
      </nav>
    </div>
  )
}
