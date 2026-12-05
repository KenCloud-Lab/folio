import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import 'katex/dist/katex.min.css'
import './styles.css'
import './design-v3.css'
import './feed-bluesky.css'
import './compose.css'
import App from './App'


// Apply the saved theme before React mounts to avoid a flash of the wrong palette.
try {
  const raw = window.localStorage.getItem('folio.mock-database.v6')
  const saved = raw ? JSON.parse(raw) : null
  const theme = saved?.preferences?.theme ?? window.localStorage.getItem('folio.theme') ?? 'system'
  const locale = saved?.preferences?.locale ?? window.localStorage.getItem('folio.locale') ?? 'en'
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme === 'system' ? 'light dark' : theme
  document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en'
} catch {
  document.documentElement.dataset.theme = 'system'
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
