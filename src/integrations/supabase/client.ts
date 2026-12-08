import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** false si faltan las variables de entorno; la app muestra una pantalla de configuración. */
export const isSupabaseConfigured = Boolean(url && publishableKey)

// Solo se usa la clave PUBLICABLE. Los permisos reales los imponen las políticas RLS;
// las operaciones sensibles pasan por Edge Functions con la clave secreta (en el servidor).
export const supabase = createClient(url || 'https://sin-configurar.invalid', publishableKey || 'sin-configurar', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
})
