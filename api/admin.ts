/**
 * Admin API. Password comes from the ADMIN_PASSWORD environment variable
 * (Vercel → Settings → Environment Variables). Login sets a signed,
 * http-only cookie that lasts 30 days.
 *
 *   GET  /api/admin                          → { loggedIn, configured }
 *   POST /api/admin { action: 'login', password }
 *   POST /api/admin { action: 'logout' }
 *   POST /api/admin { action: 'upsert', table, row }
 *   POST /api/admin { action: 'delete', table, id }
 *   POST /api/admin { action: 'seed', rows: { fabrics, faqs, reviews, meters_guide } }
 *   POST /api/admin?action=upload&folder=x   (body: image/jpeg) → { url }
 */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { put } from '@vercel/blob'
import { db, ensureSchema, json } from './_shared.js'

const COOKIE = 'kc_admin'
const MAX_AGE = 60 * 60 * 24 * 30

const TABLES = {
  fabrics: ['id', 'name', 'category', 'price_per_meter', 'note', 'description', 'colors', 'image', 'sort_order'],
  faqs: ['id', 'question', 'answer', 'sort_order'],
  reviews: ['id', 'name', 'city', 'text', 'sort_order'],
  meters_guide: ['id', 'label', 'meters', 'note', 'sort_order'],
} as const

type Table = keyof typeof TABLES

/**
 * Blob credentials. Newer Vercel projects connect a store with only
 * BLOB_STORE_ID (the library then signs in with Vercel's OIDC token, no secret
 * needed). Older ones set BLOB_READ_WRITE_TOKEN, sometimes with a prefix.
 */
function blobToken() {
  if (process.env.BLOB_READ_WRITE_TOKEN) return process.env.BLOB_READ_WRITE_TOKEN
  for (const [key, value] of Object.entries(process.env)) {
    if (value && key.endsWith('READ_WRITE_TOKEN') && value.startsWith('vercel_blob_rw_')) return value
  }
  return ''
}

function blobConnected() {
  return Boolean(blobToken() || process.env.BLOB_STORE_ID)
}

function password() {
  return process.env.ADMIN_PASSWORD ?? ''
}

function sign(value: string) {
  const secret = `${process.env.SESSION_SECRET ?? ''}:${password()}`
  return createHmac('sha256', secret).update(value).digest('base64url')
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && timingSafeEqual(ab, bb)
}

function isLoggedIn(request: Request) {
  if (!password()) return false
  const cookie = request.headers.get('cookie') ?? ''
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))
  if (!match) return false
  const [expires, sig] = decodeURIComponent(match[1]).split('.')
  if (!expires || !sig || Number(expires) < Date.now()) return false
  return safeEqual(sig, sign(expires))
}

function sessionCookie(request: Request, value: string, maxAge: number) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  return `${COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

function isTable(value: unknown): value is Table {
  return typeof value === 'string' && value in TABLES
}

async function upsert(table: Table, row: Record<string, unknown>) {
  const sql = db()!
  const cols = TABLES[table].filter((c) => c in row)
  if (!cols.includes('id') || typeof row.id !== 'string' || !row.id) {
    throw new Error('Row needs an id.')
  }
  const values = cols.map((c) => (c === 'colors' ? JSON.stringify(row[c] ?? []) : row[c]))
  const placeholders = cols.map((c, i) => (c === 'colors' ? `$${i + 1}::jsonb` : `$${i + 1}`))
  const updates = cols
    .filter((c) => c !== 'id')
    .map((c) => `${c} = excluded.${c}`)
    .concat('updated_at = now()')
  await sql.query(
    `insert into ${table} (${cols.join(', ')}) values (${placeholders.join(', ')})
     on conflict (id) do update set ${updates.join(', ')}`,
    values,
  )
}

export async function GET(request: Request) {
  return json({
    loggedIn: isLoggedIn(request),
    configured: Boolean(password() && db()),
    photos: blobConnected(),
  })
}

export async function POST(request: Request) {
  const url = new URL(request.url)

  // ——— Image upload (raw body) ———
  if (url.searchParams.get('action') === 'upload') {
    if (!isLoggedIn(request)) return json({ error: 'Please sign in again.' }, { status: 401 })
    const token = blobToken() || undefined
    if (!blobConnected()) {
      return json({ error: 'Photo storage is not connected (Vercel Blob).' }, { status: 503 })
    }
    const folder = (url.searchParams.get('folder') ?? 'misc').replace(/[^a-z0-9/_-]/gi, '').slice(0, 80)
    const body = await request.arrayBuffer()
    if (!body.byteLength) return json({ error: 'Empty file.' }, { status: 400 })
    if (body.byteLength > 4_000_000) return json({ error: 'Photo is too large.' }, { status: 413 })
    const blob = await put(`fabrics/${folder}/photo.jpg`, body, {
      access: 'public',
      contentType: 'image/jpeg',
      addRandomSuffix: true,
      token,
    })
    return json({ url: blob.url })
  }

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return json({ error: 'Bad request.' }, { status: 400 })
  }

  // ——— Login / logout ———
  if (body.action === 'login') {
    if (!password()) {
      return json({ error: 'ADMIN_PASSWORD is not set in Vercel yet.' }, { status: 503 })
    }
    const given = typeof body.password === 'string' ? body.password : ''
    if (!safeEqual(given, password())) {
      await new Promise((r) => setTimeout(r, 800))
      return json({ error: 'Wrong password.' }, { status: 401 })
    }
    const expires = String(Date.now() + MAX_AGE * 1000)
    return json(
      { ok: true },
      { headers: { 'set-cookie': sessionCookie(request, `${expires}.${sign(expires)}`, MAX_AGE) } },
    )
  }

  if (body.action === 'logout') {
    return json({ ok: true }, { headers: { 'set-cookie': sessionCookie(request, '', 0) } })
  }

  // ——— Everything below needs a signed-in admin ———
  if (!isLoggedIn(request)) return json({ error: 'Please sign in again.' }, { status: 401 })
  const sql = db()
  if (!sql) return json({ error: 'Database is not connected (Neon).' }, { status: 503 })

  try {
    await ensureSchema()

    if (body.action === 'upsert' && isTable(body.table) && body.row && typeof body.row === 'object') {
      await upsert(body.table, body.row as Record<string, unknown>)
      return json({ ok: true })
    }

    if (body.action === 'delete' && isTable(body.table) && typeof body.id === 'string') {
      await sql.query(`delete from ${body.table} where id = $1`, [body.id])
      return json({ ok: true })
    }

    if (body.action === 'seed' && body.rows && typeof body.rows === 'object') {
      const rows = body.rows as Partial<Record<Table, Record<string, unknown>[]>>
      for (const table of Object.keys(TABLES) as Table[]) {
        for (const row of rows[table] ?? []) await upsert(table, row)
      }
      return json({ ok: true })
    }

    return json({ error: 'Unknown action.' }, { status: 400 })
  } catch (err) {
    console.error(err)
    return json({ error: err instanceof Error ? err.message : 'Database error.' }, { status: 500 })
  }
}
