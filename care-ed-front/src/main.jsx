import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// After a new deploy, an open tab may request old file names that no longer
// exist. Reload once to pick up the new version instead of showing a blank page.
window.addEventListener('vite:preloadError', (event) => {
  try {
    if (sessionStorage.getItem('chunkReloaded')) return
    sessionStorage.setItem('chunkReloaded', '1')
  } catch {
    return
  }
  event.preventDefault()
  window.location.reload()
})
window.addEventListener('load', () => {
  setTimeout(() => {
    try { sessionStorage.removeItem('chunkReloaded') } catch { /* storage unavailable */ }
  }, 10000)
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
