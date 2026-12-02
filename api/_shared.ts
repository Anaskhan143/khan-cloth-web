/**
 * Helpers shared by the Vercel functions in /api.
 * Files starting with "_" are not deployed as their own endpoints.
 */

export const SHOP_NAME = 'Khan Cloth and Tailoring Shop'
export const SHOP_DESCRIPTION =
  'Premium fabrics and shalwar kameez stitching in F-8 Markaz, Islamabad. Free delivery all over Pakistan — order on WhatsApp.'

export type FabricRow = {
  id: string
  name: string
  category: string
  price_per_meter: number
  note: string
  description: string
  colors: Array<{ name?: string; image?: string; stock?: string }> | null
  image: string | null
  updated_at?: string
}

function supabaseEnv() {
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key || url.includes('YOUR_PROJECT')) return null
  return { url: url.replace(/\/$/, ''), key }
}

export async function selectFabrics(query: string): Promise<FabricRow[]> {
  const env = supabaseEnv()
  if (!env) return []
  try {
    const res = await fetch(`${env.url}/rest/v1/fabrics?${query}`, {
      headers: { apikey: env.key, Authorization: `Bearer ${env.key}` },
    })
    if (!res.ok) return []
    return (await res.json()) as FabricRow[]
  } catch {
    return []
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

export const GARMENT_CATEGORIES = ['Shalwar Kameez', 'Waistcoat', 'Coat']
