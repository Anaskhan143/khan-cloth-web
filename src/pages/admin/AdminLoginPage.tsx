import '../../admin.css'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../../context/AuthContext'

export function AdminLoginPage() {
  const { signIn, loggedIn, ready, configured } = useAdminAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (ready && loggedIn) {
    return <Navigate to="/admin" replace />
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const message = await signIn(password)
    setBusy(false)
    if (message) {
      setError(message)
      return
    }
    navigate('/admin', { replace: true })
  }

  return (
    <div className="admin-login">
      <form className="admin-card" onSubmit={onSubmit}>
        <p className="admin-kicker">Khan Cloth</p>
        <h1>Admin sign in</h1>
        <p className="admin-muted">Enter the admin password.</p>

        {ready && !configured ? (
          <div className="admin-alert">
            Admin is not set up yet. In Vercel, connect a <strong>Neon</strong> database and add
            an <code>ADMIN_PASSWORD</code> environment variable, then redeploy. (Admin only works
            on the deployed site, not in <code>npm run dev</code>.)
          </div>
        ) : null}

        <label className="admin-field">
          <span>Password</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus
          />
        </label>

        {error ? <p className="admin-error">{error}</p> : null}

        <button type="submit" className="admin-btn" disabled={busy || !password}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>

        <Link className="admin-link" to="/">
          ← Back to site
        </Link>
      </form>
    </div>
  )
}
