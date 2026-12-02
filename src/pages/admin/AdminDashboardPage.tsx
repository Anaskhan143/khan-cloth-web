import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useContent } from '../../context/ContentContext'
import { cleanupPhotos, storageInfo, type StorageInfo } from '../../lib/adminApi'
import { seedStarterContent } from '../../lib/contentApi'
import { importOldSupabase, oldSupabaseAvailable } from '../../lib/importOldSupabase'

function mb(bytes: number) {
  return bytes >= 1024 ** 3
    ? `${(bytes / 1024 ** 3).toFixed(2)} GB`
    : `${(bytes / 1024 ** 2).toFixed(1)} MB`
}

export function AdminDashboardPage() {
  const { fabrics, faqs, reviews, meters, refresh, usingLive } = useContent()
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [storage, setStorage] = useState<StorageInfo | null>(null)
  const [storageError, setStorageError] = useState<string | null>(null)

  const loadStorage = useCallback(async () => {
    try {
      setStorage(await storageInfo())
      setStorageError(null)
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Could not read photo storage.')
    }
  }, [])

  useEffect(() => {
    void loadStorage()
  }, [loadStorage])

  const cleanup = async () => {
    if (!storage?.unused) return
    if (
      !window.confirm(
        `Permanently delete ${storage.unused} photo file(s) (${mb(storage.unusedBytes)}) that no fabric uses? This cannot be undone.`,
      )
    )
      return
    setBusy(true)
    try {
      const result = await cleanupPhotos()
      setMessage(`Deleted ${result.deleted} unused photo(s), freed ${mb(result.freedBytes)}.`)
      await loadStorage()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Clean-up failed.')
    } finally {
      setBusy(false)
    }
  }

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
      await loadStorage()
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

      <div className="admin-card block">
        <h3>Photo storage</h3>
        {storage ? (
          <>
            <p className="admin-muted">
              {mb(storage.bytes)} of {mb(storage.limitBytes)} free space used · {storage.files}{' '}
              photo file(s)
            </p>
            <div className="admin-meter" aria-hidden>
              <span style={{ width: `${Math.min(100, (storage.bytes / storage.limitBytes) * 100)}%` }} />
            </div>
            {storage.unused ? (
              <>
                <p className="admin-muted">
                  {storage.unused} photo file(s) ({mb(storage.unusedBytes)}) are not used by any
                  fabric — left over from deleted or replaced photos.
                </p>
                <button
                  type="button"
                  className="admin-btn"
                  onClick={() => void cleanup()}
                  disabled={busy}
                >
                  Delete unused photos
                </button>
              </>
            ) : (
              <p className="admin-muted">No unused photos — nothing to clean up.</p>
            )}
          </>
        ) : (
          <p className="admin-muted">{storageError ?? 'Checking…'}</p>
        )}
      </div>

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
