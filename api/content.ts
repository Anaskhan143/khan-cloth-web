/** Public: everything the website shows, in one request. */
import { db, ensureSchema, json } from './_shared.js'

export async function GET() {
  const sql = db()
  if (!sql) return json({ error: 'Database not connected' }, { status: 503 })

  try {
    await ensureSchema()
    const [fabrics, faqs, reviews, meters] = await Promise.all([
      sql.query('select * from fabrics order by sort_order asc'),
      sql.query('select id, question, answer from faqs order by sort_order asc'),
      sql.query('select id, name, city, text from reviews order by sort_order asc'),
      sql.query('select id, label, meters, note from meters_guide order by sort_order asc'),
    ])
    return json(
      { fabrics, faqs, reviews, meters },
      { headers: { 'cache-control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=300' } },
    )
  } catch (err) {
    console.error(err)
    return json({ error: 'Database error' }, { status: 500 })
  }
}
