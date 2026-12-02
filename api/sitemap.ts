import { originOf, selectFabrics } from './_shared.js'

export async function GET(request: Request) {
  const origin = originOf(request)
  const rows = await selectFabrics()

  const urls = [
    { loc: `${origin}/`, priority: '1.0' },
    { loc: `${origin}/stitching`, priority: '0.9' },
    ...rows.map((row) => ({
      loc: `${origin}/collection/${row.id}`,
      priority: '0.7',
      lastmod: row.updated_at ? new Date(row.updated_at).toISOString().slice(0, 10) : undefined,
    })),
  ]

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) =>
      `  <url><loc>${u.loc}</loc>${'lastmod' in u && u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<priority>${u.priority}</priority></url>`,
  )
  .join('\n')}
</urlset>
`

  return new Response(body, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
