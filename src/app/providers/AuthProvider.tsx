import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/integrations/supabase/client'
import { signOut as apiSignOut } from '@/features/auth/api'
import { useProfileById } from '@/features/profile/hooks'
import type { Profile } from '@/types'

interface AuthContextValue {
  /** true mientras se restaura la sesión guardada. */
  initializing: boolean
  session: Session | null
  user: User | null
  /** Perfil del usuario con sesión; null si no hay sesión o aún no carga. */
  profile: Profile | null
  /** true mientras carga el perfil de una sesión ya abierta. */
  profileLoading: boolean
  /** Hubo un error de red/servidor al cargar el perfil. */
  profileError: boolean
  /** Hay sesión pero el usuario no tiene perfil (cuenta incompleta). */
  profileMissing: boolean
  signOut: () => Promise<void>
  refetchProfile: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [initializing, setInitializing] = useState(true)

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setInitializing(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      // Solo se actualiza estado: no se llama a Supabase aquí dentro (evita bloqueos del cliente).
      setSession(next)
      if (event === 'SIGNED_OUT') qc.clear()
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [qc])

  const userId = session?.user.id
  const profileQuery = useProfileById(userId)

  const signOut = useCallback(async () => {
    await apiSignOut()
    qc.clear() // ninguna información de la sesión anterior queda en memoria
  }, [qc])

  const value = useMemo<AuthContextValue>(
    () => ({
      initializing,
      session,
      user: session?.user ?? null,
      profile: profileQuery.data ?? null,
      profileLoading: Boolean(userId) && profileQuery.isLoading,
      profileError: Boolean(userId) && profileQuery.isError,
      profileMissing: Boolean(userId) && profileQuery.isSuccess && profileQuery.data === null,
      signOut,
      refetchProfile: () => void profileQuery.refetch(),
    }),
    [initializing, session, userId, profileQuery, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
