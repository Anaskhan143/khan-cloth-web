/**
 * Serves /collection/:id with the fabric's own title, description and photo
 * baked into the HTML, so links shared on WhatsApp / Facebook show a proper
 * preview card. The React app then loads exactly as on every other page.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  GARMENT_CATEGORIES,
  SHOP_NAME,
  escapeHtml,
  originOf,
  selectFabrics,
} from './_shared.js'

let cachedShell: string | null = null

async function loadShell(origin: string) {
  if (cachedShell) return cachedShell
  try {
    cachedShell = await readFile(join(process.cwd(), 'dist', 'index.html'), 'utf8')
  } catch {
    const res = await fetch(`${origin}/index.html`)
    cachedShell = await res.text()
  }
  return cachedShell
}

function setTag(html: string, pattern: RegExp, replacement: string) {
  return pattern.test(html) ? html.replace(pattern, replacement) : html
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const id = (url.searchParams.get('id') ?? '').trim()
  const origin = originOf(request)

  const [shell, rows] = await Promise.all([
    loadShell(origin),
    /^[a-z0-9-]+$/i.test(id)
      ? selectFabrics(`id=eq.${encodeURIComponent(id)}&select=*&limit=1`)
      : Promise.resolve([]),
  ])

  const fabric = rows[0]
  let html = shell

  if (fabric) {
    const garment = GARMENT_CATEGORIES.includes(fabric.category)
    const unit = garment ? 'piece' : 'metre'
    const price = `Rs ${fabric.price_per_meter.toLocaleString('en-PK')}`
    const pageUrl = `${origin}/collection/${fabric.id}`
    const colors = Array.isArray(fabric.colors) ? fabric.colors : []
    const image = fabric.image || colors.find((c) => c.image)?.image || `${origin}/logo.png`
    const title = `${fabric.name} — ${price}/${unit} | Khan Cloth`
    const colorNames = colors.map((c) => c.name).filter(Boolean).join(', ')
    const description = [
      fabric.note || fabric.category,
      colorNames ? `Colours: ${colorNames}.` : '',
      'Free delivery all over Pakistan. Order on WhatsApp.',
    ]
      .filter(Boolean)
      .join(' ')

    const t = escapeHtml(title)
    const d = escapeHtml(description)
    const img = escapeHtml(image)

    html = setTag(html, /<title>[\s\S]*?<\/title>/, `<title>${t}</title>`)
    html = setTag(html, /<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${d}" />`)
    html = setTag(html, /<meta\s+property="og:title"[\s\S]*?\/>/, `<meta property="og:title" content="${t}" />`)
    html = setTag(html, /<meta\s+property="og:description"[\s\S]*?\/>/, `<meta property="og:description" content="${d}" />`)
    html = setTag(html, /<meta\s+property="og:image"[\s\S]*?\/>/, `<meta property="og:image" content="${img}" />`)
    html = setTag(html, /<meta\s+property="og:url"[\s\S]*?\/>/, `<meta property="og:url" content="${escapeHtml(pageUrl)}" />`)
    html = setTag(html, /<link\s+rel="canonical"[\s\S]*?\/>/, `<link rel="canonical" href="${escapeHtml(pageUrl)}" />`)
    html = setTag(html, /<meta\s+property="og:type"[\s\S]*?\/>/, '<meta property="og:type" content="product" />')

    const inStock = colors.some((c) => c.stock === 'in_stock' || c.stock === 'low')
    const productLd = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: fabric.name,
      description: fabric.description || fabric.note,
      category: fabric.category,
      image: [image],
      url: pageUrl,
      brand: { '@type': 'Brand', name: SHOP_NAME },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'PKR',
        price: fabric.price_per_meter,
        availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder',
        url: pageUrl,
      },
    }
    const ld = JSON.stringify(productLd).replace(/</g, '\\u003c')
    html = html.replace('</head>', `<script type="application/ld+json">${ld}</script></head>`)
  }

  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400',
    },
  })
}
