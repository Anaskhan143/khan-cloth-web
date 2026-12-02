/**
 * One-time move from the old Supabase project into Neon + Vercel Blob.
 * Runs in the admin's browser: reads the old public tables, re-uploads every
 * photo (shrunk to website size), and saves the rows through /api/admin.
 * Safe to run more than once — rows are matched by id.
 */
import { faqs as staticFaqs } from '../data/faq'
import { metersGuide as staticMeters } from '../data/metersGuide'
import { reviews as staticReviews } from '../data/reviews'
import { db, type AdminTable } from './adminApi'
import { uploadFabricImage } from './storage'

const OLD_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '')
const OLD_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const oldSupabaseAvailable = Boolean(OLD_URL && OLD_KEY && !OLD_URL.includes('YOUR_PROJECT'))

type Row = Record<string, unknown>
type OldColor = { id?: string; name?: string; swatch?: string; stock?: string; image?: string }

async function readTable(table: string): Promise<Row[]> {
  const res = await fetch(`${OLD_URL}/rest/v1/${table}?select=*&order=sort_order.asc`, {
    headers: { apikey: OLD_KEY!, Authorization: `Bearer ${OLD_KEY}` },
  })
  if (!res.ok) throw new Error(`Old database did not answer (${table}: ${res.status}). Is it paused?`)
  return (await res.json()) as Row[]
}

/** Download a photo from the old storage and upload it to Blob; returns the new URL. */
async function copyPhoto(url: string, folder: string) {
  if (!url.includes('.supabase.co/')) return url
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Could not download a photo (${res.status}).`)
  const blob = await res.blob()
  return uploadFabricImage(new File([blob], 'photo.jpg', { type: blob.type || 'image/jpeg' }), folder)
}

async function save(table: AdminTable, row: Row) {
  const { error } = await db.from(table).upsert(row)
  if (error) throw new Error(error.message)
}

export async function importOldSupabase(progress: (message: string) => void) {
  if (!oldSupabaseAvailable) throw new Error('Old Supabase details are not available.')

  progress('Reading old database…')
  const [fabrics, faqs, reviews, meters] = await Promise.all([
    readTable('fabrics'),
    readTable('faqs'),
    readTable('reviews'),
    readTable('meters_guide'),
  ])

  const photoTotal = fabrics.reduce(
    (n, f) =>
      n + (f.image ? 1 : 0) + ((f.colors as OldColor[] | null) ?? []).filter((c) => c.image).length,
    0,
  )
  let photoDone = 0
  const step = () => progress(`Copying photos… ${++photoDone} of ${photoTotal}`)

  for (const [i, f] of fabrics.entries()) {
    const id = String(f.id)
    const image = f.image ? await copyPhoto(String(f.image), `covers/${id}`).finally(step) : null
    const colors: OldColor[] = []
    for (const c of (f.colors as OldColor[] | null) ?? []) {
      colors.push(
        c.image
          ? { ...c, image: await copyPhoto(c.image, `colors/${id}/${c.id ?? 'colour'}`).finally(step) }
          : c,
      )
    }
    await save('fabrics', {
      id,
      name: f.name,
      category: f.category,
      price_per_meter: f.price_per_meter,
      note: f.note ?? '',
      description: f.description ?? '',
      colors,
      image,
      sort_order: f.sort_order ?? i,
    })
  }

  progress('Saving FAQs, reviews and metres guide…')
  // Old tables that were empty get the website's built-in text instead.
  const faqRows = faqs.length
    ? faqs
    : staticFaqs.map((x, i) => ({ id: x.id, question: x.question, answer: x.answer, sort_order: i }))
  const reviewRows = reviews.length
    ? reviews
    : staticReviews.map((x, i) => ({ id: x.id, name: x.name, city: x.city, text: x.text, sort_order: i }))
  const meterRows = meters.length
    ? meters
    : staticMeters.map((x, i) => ({ id: x.id, label: x.label, meters: x.meters, note: x.note, sort_order: i }))

  for (const r of faqRows) await save('faqs', r)
  for (const r of reviewRows) await save('reviews', r)
  for (const r of meterRows) await save('meters_guide', r)

  return { fabrics: fabrics.length, photos: photoTotal }
}
