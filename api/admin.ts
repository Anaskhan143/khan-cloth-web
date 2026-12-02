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
 *   POST /api/admin { action: 'delete-photos', urls }   → deletes files no fabric uses any more
 *   POST /api/admin { action: 'storage' }               → { bytes, files, unused, unusedBytes }
 *   POST /api/admin { action: 'cleanup' }               → deletes every unused photo file
 *   POST /api/admin?action=upload&folder=x   (body: image/jpeg) → { url }
 */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { del, list, put } from '@vercel/blob'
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

const BLOB_HOST = '.blob.vercel-storage.com'
const FREE_BYTES = 1024 ** 3

function isBlobUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    return new URL(value).hostname.endsWith(BLOB_HOST)
  } catch {
    return false
  }
}

/** Every photo URL a fabric row still points to. */
async function usedPhotoUrls() {
  const rows = (await db()!.query('select image, colors from fabrics')) as Array<{
    image: string | null
    colors: Array<{ image?: string }> | null
  }>
  const used = new Set<string>()
  for (const row of rows) {
    if (row.image) used.add(row.image)
    for (const c of row.colors ?? []) if (c.image) used.add(c.image)
  }
  return used
}

async function allPhotoFiles() {
  const files: Array<{ url: string; size: number }> = []
  let cursor: string | undefined
  do {
    const page = await list({ prefix: 'fabrics/', cursor, limit: 1000, token: blobToken() || undefined })
    files.push(...page.blobs.map((b) => ({ url: b.url, size: b.size })))
    cursor = page.hasMore ? page.cursor : undefined
  } while (cursor)
  return files
}

async function deletePhotos(urls: string[]) {
  const unique = [...new Set(urls)].filter(isBlobUrl)
  if (!unique.length) return 0
  for (let i = 0; i < unique.length; i += 100) {
    await del(unique.slice(i, i + 100), { token: blobToken() || undefined })
  }
  return unique.length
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

    if (body.action === 'delete-photos' && Array.isArray(body.urls)) {
      if (!blobConnected()) return json({ deleted: 0 })
      // Never delete a file that any fabric still shows.
      const used = await usedPhotoUrls()
      const deleted = await deletePhotos(body.urls.filter((u) => isBlobUrl(u) && !used.has(u)))
      return json({ deleted })
    }

    if (body.action === 'storage' || body.action === 'cleanup') {
      if (!blobConnected()) return json({ error: 'Photo storage is not connected.' }, { status: 503 })
      const [files, used] = await Promise.all([allPhotoFiles(), usedPhotoUrls()])
      const unused = files.filter((f) => !used.has(f.url))
      if (body.action === 'cleanup') {
        const deleted = await deletePhotos(unused.map((f) => f.url))
        return json({ deleted, freedBytes: unused.reduce((n, f) => n + f.size, 0) })
      }
      return json({
        bytes: files.reduce((n, f) => n + f.size, 0),
        files: files.length,
        unused: unused.length,
        unusedBytes: unused.reduce((n, f) => n + f.size, 0),
        limitBytes: FREE_BYTES,
      })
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
