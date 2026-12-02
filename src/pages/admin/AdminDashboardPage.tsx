import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useContent } from '../../context/ContentContext'
import { seedStarterContent } from '../../lib/contentApi'
import { importOldSupabase, oldSupabaseAvailable } from '../../lib/importOldSupabase'

export function AdminDashboardPage() {
  const { fabrics, faqs, reviews, meters, refresh, usingLive } = useContent()
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const seed = async () => {
    setBusy(true)
    setMessage(null)
    try {
      await seedStarterContent()
      await refresh()
      setMessage('Starter content copied into the database.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not seed content.')
    } finally {
      setBusy(false)
    }
  }

  const importOld = async () => {
    if (!window.confirm('Copy fabrics and photos from the old Supabase database into the new one?')) return
    setBusy(true)
    setMessage(null)
    try {
      const result = await importOldSupabase(setMessage)
      await refresh()
      setMessage(`Done — ${result.fabrics} fabrics and ${result.photos} photos copied.`)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Import failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-stack">
      <header className="admin-page-head">
        <h2>Dashboard</h2>
        <p className="admin-muted">
          {usingLive
            ? 'Connected to the database — edits appear on the website after you save.'
            : 'Database is empty or not connected — the website is showing the built-in sample catalogue. Use “Import from old Supabase” below, then edit.'}
        </p>
      </header>

      <div className="admin-stats">
        <Link to="/admin/fabrics" className="admin-stat">
          <strong>{fabrics.length}</strong>
          <span>Collections</span>
        </Link>
        <Link to="/admin/faqs" className="admin-stat">
          <strong>{faqs.length}</strong>
          <span>FAQs</span>
        </Link>
        <Link to="/admin/reviews" className="admin-stat">
          <strong>{reviews.length}</strong>
          <span>Reviews</span>
        </Link>
        <Link to="/admin/meters" className="admin-stat">
          <strong>{meters.length}</strong>
          <span>Meters</span>
        </Link>
      </div>

      {message ? <p className="admin-note">{message}</p> : null}

      {oldSupabaseAvailable ? (
        <div className="admin-card block">
          <h3>Move data from old Supabase</h3>
          <p className="admin-muted">
            Copies your fabrics, colours and photos from the old Supabase database into the new
            one. Safe to run again.
          </p>
          <button type="button" className="admin-btn" onClick={() => void importOld()} disabled={busy}>
            {busy ? 'Working…' : 'Import from old Supabase'}
          </button>
        </div>
      ) : null}

      <div className="admin-card block">
        <h3>Sample data</h3>
        <p className="admin-muted">
          Only if you want the website's sample fabrics (dummy names and prices) in the database.
        </p>
        <button type="button" className="admin-btn" onClick={() => void seed()} disabled={busy}>
          {busy ? 'Working…' : 'Import sample content'}
        </button>
      </div>
    </div>
  )
}
