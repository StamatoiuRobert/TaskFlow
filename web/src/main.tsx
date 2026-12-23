import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { router } from '@/routes'
import { initTheme } from '@/lib/theme'

initTheme(router)   // ?theme=dark / ?theme=light

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
