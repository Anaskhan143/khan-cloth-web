import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { adminLogin, adminLogout, adminStatus } from '../lib/adminApi'

type AuthContextValue = {
  ready: boolean
  /** Server has ADMIN_PASSWORD and a database connected */
  configured: boolean
  loggedIn: boolean
  signIn: (password: string) => Promise<string | null>
  signOut: () => Promise<void>
  recheck: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [configured, setConfigured] = useState(false)
  const [loggedIn, setLoggedIn] = useState(false)

  const recheck = useCallback(async () => {
    const status = await adminStatus()
    setConfigured(status.configured)
    setLoggedIn(status.loggedIn)
    setReady(true)
  }, [])

  const signIn = async (password: string) => {
    const message = await adminLogin(password)
    if (!message) setLoggedIn(true)
    return message
  }

  const signOut = async () => {
    await adminLogout()
    setLoggedIn(false)
  }

  return (
    <AuthContext.Provider value={{ ready, configured, loggedIn, signIn, signOut, recheck }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

/** Use on admin pages: asks the server once whether the admin is signed in. */
// eslint-disable-next-line react/only-export-components
export function useAdminAuth() {
  const auth = useAuth()
  const { ready, recheck } = auth
  useEffect(() => {
    if (!ready) void recheck()
  }, [ready, recheck])
  return auth
}
