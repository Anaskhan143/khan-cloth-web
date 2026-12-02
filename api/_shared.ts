/**
 * Helpers shared by the Vercel functions in /api.
 * Files starting with "_" are not deployed as their own endpoints.
 *
 * Database: Neon Postgres (free, never pauses). Connect it in Vercel →
 * Storage → Neon; that sets DATABASE_URL automatically.
 */
import { neon } from '@neondatabase/serverless'

export const SHOP_NAME = 'Khan Cloth and Tailoring Shop'

export type FabricRow = {
  id: string
  name: string
  category: string
  price_per_meter: number
  note: string
  description: string
  colors: Array<{ name?: string; image?: string; stock?: string }> | null
  image: string | null
  sort_order: number
  updated_at?: string
}

export function databaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || ''
}

let client: ReturnType<typeof neon> | null = null

export function db() {
  const url = databaseUrl()
  if (!url) return null
  client ??= neon(url)
  return client
}

let schemaReady = false

/** Creates the tables the first time they are needed. Safe to call often. */
export async function ensureSchema() {
  const sql = db()
  if (!sql || schemaReady) return
  await sql.query(`
    create table if not exists fabrics (
      id text primary key,
      name text not null,
      category text not null,
      price_per_meter integer not null default 0,
      note text not null default '',
      description text not null default '',
      colors jsonb not null default '[]'::jsonb,
      image text,
      sort_order integer not null default 0,
      updated_at timestamptz not null default now()
    )`)
  await sql.query(`
    create table if not exists faqs (
      id text primary key,
      question text not null,
      answer text not null,
      sort_order integer not null default 0,
      updated_at timestamptz not null default now()
    )`)
  await sql.query(`
    create table if not exists reviews (
      id text primary key,
      name text not null,
      city text not null,
      text text not null,
      sort_order integer not null default 0,
      updated_at timestamptz not null default now()
    )`)
  await sql.query(`
    create table if not exists meters_guide (
      id text primary key,
      label text not null,
      meters text not null,
      note text not null default '',
      sort_order integer not null default 0,
      updated_at timestamptz not null default now()
    )`)
  schemaReady = true
}

export async function selectFabrics(): Promise<FabricRow[]> {
  const sql = db()
  if (!sql) return []
  try {
    await ensureSchema()
    return (await sql.query('select * from fabrics order by sort_order asc')) as FabricRow[]
  } catch {
    return []
  }
}

export async function selectFabric(id: string): Promise<FabricRow | null> {
  const sql = db()
  if (!sql) return null
  try {
    await ensureSchema()
    const rows = (await sql.query('select * from fabrics where id = $1 limit 1', [id])) as FabricRow[]
    return rows[0] ?? null
  } catch {
    return null
  }
}

export function originOf(request: Request) {
  const url = new URL(request.url)
  const host = request.headers.get('x-forwarded-host') ?? url.host
  const proto = request.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', '')
  return `${proto}://${host}`
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function json(data: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers)
  headers.set('content-type', 'application/json; charset=utf-8')
  return new Response(JSON.stringify(data), { ...init, headers })
}

export const GARMENT_CATEGORIES = ['Shalwar Kameez', 'Waistcoat', 'Coat']
