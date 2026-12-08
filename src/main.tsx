import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './styles/index.css'
import { App } from './app/App'
import { MissingConfig } from './app/MissingConfig'
import { isSupabaseConfigured } from './integrations/supabase/client'

// El service worker solo precachea archivos estáticos; se actualiza solo al publicar una versión nueva.
registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>{isSupabaseConfigured ? <App /> : <MissingConfig />}</StrictMode>,
)
