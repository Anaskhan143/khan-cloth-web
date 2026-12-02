import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { inject, track } from '@vercel/analytics'
import App from './App.tsx'

// Visitor stats (enable "Web Analytics" for this project in the Vercel dashboard).
inject()

// Count every WhatsApp button press, and which page it came from.
document.addEventListener('click', (event) => {
  const link = (event.target as Element | null)?.closest?.('a[href^="https://wa.me"]')
  if (!link) return
  track('WhatsApp click', {
    page: window.location.pathname,
    button: (link.textContent || link.getAttribute('aria-label') || '').trim().slice(0, 60),
  })
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
