/** Browser-side calls to /api/admin (see api/admin.ts). */

type Result = { error: { message: string } | null }

async function post(body: unknown): Promise<Result> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body),
    })
    if (res.ok) return { error: null }
    const data = (await res.json().catch(() => ({}))) as { error?: string }
    return { error: { message: data.error ?? `Request failed (${res.status}).` } }
  } catch {
    return { error: { message: 'Could not reach the server. Check your internet.' } }
  }
}

export type AdminTable = 'fabrics' | 'faqs' | 'reviews' | 'meters_guide'

/** Small table helper: db.from('faqs').upsert(row) / db.from('faqs').delete().eq('id', id) */
export const db = {
  from(table: AdminTable) {
    return {
      upsert: (row: Record<string, unknown>) => post({ action: 'upsert', table, row }),
      delete: () => ({
        eq: (_column: 'id', id: string) => post({ action: 'delete', table, id }),
      }),
    }
  },
}

export async function adminStatus(): Promise<{ loggedIn: boolean; configured: boolean }> {
  try {
    const res = await fetch('/api/admin', { credentials: 'same-origin' })
    if (!res.ok) return { loggedIn: false, configured: false }
    return (await res.json()) as { loggedIn: boolean; configured: boolean }
  } catch {
    return { loggedIn: false, configured: false }
  }
}

export async function adminLogin(password: string) {
  const { error } = await post({ action: 'login', password })
  return error?.message ?? null
}

export async function adminLogout() {
  await post({ action: 'logout' })
}

export async function adminSeed(rows: Record<AdminTable, Record<string, unknown>[]>) {
  const { error } = await post({ action: 'seed', rows })
  if (error) throw new Error(error.message)
}

export async function adminUpload(file: Blob, folder: string): Promise<string> {
  const res = await fetch(`/api/admin?action=upload&folder=${encodeURIComponent(folder)}`, {
    method: 'POST',
    headers: { 'content-type': 'image/jpeg' },
    credentials: 'same-origin',
    body: file,
  })
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
  if (!res.ok || !data.url) throw new Error(data.error ?? 'Upload failed.')
  return data.url
}
