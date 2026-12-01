import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

// Admin lives at /#/admin/... (HashRouter works on GitHub Pages without
// server rewrites). Each side is a separate lazy chunk so public visitors
// never download admin code, and the public global CSS never reaches the admin.
const isAdminRoute = () =>
  window.location.hash.startsWith('#/admin') ||
  new URLSearchParams(window.location.search).get('cms') === 'reset'

if (isAdminRoute()) {
  import('./admin/main')
} else {
  import('./App.jsx').then(({ default: App }) => {
    createRoot(document.getElementById('root')).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
  // Typing an admin URL into an already-open public page: load the admin app.
  window.addEventListener('hashchange', () => {
    if (isAdminRoute()) window.location.reload()
  })
}
