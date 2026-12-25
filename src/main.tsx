import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import { App } from './app/App'
import { MissingConfig } from './app/MissingConfig'
import { isSupabaseConfigured } from './integrations/supabase/client'
import { setupUpdates } from './app/updates'

// El service worker solo precachea archivos estáticos. Las versiones nuevas se aplican solas en un momento seguro.
setupUpdates()

createRoot(document.getElementById('root')!).render(
  <StrictMode>{isSupabaseConfigured ? <App /> : <MissingConfig />}</StrictMode>,
)
