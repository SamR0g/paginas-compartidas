import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RequireAuth, RequireRole } from '@/app/guards/guards'
import type { Profile } from '@/types'

const authState = vi.hoisted(() => ({ value: {} as Record<string, unknown> }))

vi.mock('@/app/providers/AuthProvider', () => ({ useAuth: () => authState.value }))

const baseProfile: Profile = {
  id: 'u1',
  username: 'ana',
  full_name: 'Ana',
  bio: null,
  avatar_path: null,
  favorite_author: null,
  favorite_book_title: null,
  role: 'member',
  status: 'active',
  joined_at: '2026-01-01T00:00:00Z',
  onboarded_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

function setAuth(overrides: Record<string, unknown>) {
  authState.value = {
    initializing: false,
    session: { user: { id: 'u1' } },
    profile: baseProfile,
    profileLoading: false,
    profileError: false,
    profileMissing: false,
    signOut: vi.fn().mockResolvedValue(undefined),
    refetchProfile: vi.fn(),
    ...overrides,
  }
}

function renderProtected(initial = '/secreto') {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route path="/entrar" element={<p>pantalla de login</p>} />
        <Route element={<RequireAuth />}>
          <Route path="/secreto" element={<p>contenido privado</p>} />
          <Route element={<RequireRole roles={['admin']} />}>
            <Route path="/admin" element={<p>panel admin</p>} />
          </Route>
          <Route path="/" element={<p>inicio</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireAuth', () => {
  beforeEach(() => setAuth({}))

  it('sin sesión redirige a /entrar y no muestra contenido privado', () => {
    setAuth({ session: null, profile: null })
    renderProtected()
    expect(screen.getByText('pantalla de login')).toBeInTheDocument()
    expect(screen.queryByText('contenido privado')).not.toBeInTheDocument()
  })

  it('con sesión activa muestra el contenido', () => {
    renderProtected()
    expect(screen.getByText('contenido privado')).toBeInTheDocument()
  })

  it('cuenta desactivada: bloquea el contenido y cierra la sesión', () => {
    const signOut = vi.fn().mockResolvedValue(undefined)
    setAuth({ profile: { ...baseProfile, status: 'disabled' }, signOut })
    renderProtected()
    expect(screen.getByText('Cuenta desactivada')).toBeInTheDocument()
    expect(screen.queryByText('contenido privado')).not.toBeInTheDocument()
    expect(signOut).toHaveBeenCalled()
  })

  it('sesión sin perfil: explica que la cuenta no está habilitada', () => {
    setAuth({ profile: null, profileMissing: true })
    renderProtected()
    expect(screen.getByText('Tu cuenta no está habilitada')).toBeInTheDocument()
    expect(screen.queryByText('contenido privado')).not.toBeInTheDocument()
  })

  it('error al cargar el perfil ofrece reintentar', () => {
    setAuth({ profile: null, profileError: true })
    renderProtected()
    expect(screen.getByText('No pudimos cargar tu cuenta')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })
})

describe('RequireRole', () => {
  beforeEach(() => setAuth({}))

  it('un integrante que entra a /admin vuelve al inicio', () => {
    renderProtected('/admin')
    expect(screen.queryByText('panel admin')).not.toBeInTheDocument()
    expect(screen.getByText('inicio')).toBeInTheDocument()
  })

  it('un administrador entra a /admin', () => {
    setAuth({ profile: { ...baseProfile, role: 'admin' } })
    renderProtected('/admin')
    expect(screen.getByText('panel admin')).toBeInTheDocument()
  })
})
