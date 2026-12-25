import { createBrowserRouter, type RouteObject } from 'react-router-dom'
import { FullScreenLoader } from '@/components/ui/Spinner'
import { AdminLayout } from './layouts/AdminLayout'
import { AppLayout } from './layouts/AppLayout'
import { DemoLayout } from '@/pages/demo/DemoLayout'
import { AuthLayout } from './layouts/AuthLayout'
import { RedirectIfSignedIn, RequireAuth, RequireOnboarded, RequireRole } from './guards/guards'
import { RouteError } from './RouteError'
import { applyUpdateIfPending, isChunkLoadError, reloadOnce } from './updates'

/** Carga diferida por página: el primer pintado solo descarga lo necesario. */
const page = <T extends Record<string, unknown>>(load: () => Promise<T>, name: keyof T): RouteObject['lazy'] =>
  async () => {
    try {
      return { Component: (await load())[name] as React.ComponentType }
    } catch (error) {
      // Archivo de una versión anterior que ya no existe: recargar trae la versión nueva.
      if (isChunkLoadError(error) && reloadOnce()) return new Promise<never>(() => {})
      throw error
    }
  }

const routes: RouteObject[] = [
  {
    // Modo espectador: público, solo lectura y con datos ficticios (no consulta la base de datos).
    path: '/demo',
    element: <DemoLayout />,
    children: [
      { index: true, lazy: page(() => import('@/pages/demo/DemoPages'), 'DemoHome') },
      { path: 'libros', lazy: page(() => import('@/pages/demo/DemoPages'), 'DemoLibrary') },
      { path: 'comunidad', lazy: page(() => import('@/pages/demo/DemoPages'), 'DemoCommunity') },
      { path: 'club', lazy: page(() => import('@/pages/demo/DemoPages'), 'DemoClub') },
    ],
  },
  {
    element: <AuthLayout />,
    children: [
      {
        // Solo /entrar redirige si ya hay sesión. /invitacion y /recuperar crean o cambian
        // la sesión durante su propio flujo y no deben ser interrumpidas.
        element: <RedirectIfSignedIn />,
        children: [{ path: '/entrar', lazy: page(() => import('@/pages/auth/LoginPage'), 'LoginPage') }],
      },
      { path: '/invitacion/:token', lazy: page(() => import('@/pages/auth/AcceptInvitationPage'), 'AcceptInvitationPage') },
      { path: '/recuperar', lazy: page(() => import('@/pages/auth/RecoverPage'), 'RecoverPage') },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      { path: '/bienvenida', lazy: page(() => import('@/pages/onboarding/WelcomePage'), 'WelcomePage') },
      {
        element: <RequireOnboarded />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, lazy: page(() => import('@/pages/dashboard/HomePage'), 'HomePage') },
              { path: 'reuniones', lazy: page(() => import('@/pages/club/MeetingsPage'), 'MeetingsPage') },
              { path: 'votaciones', lazy: page(() => import('@/pages/club/PollsPage'), 'PollsPage') },
              { path: 'retos', lazy: page(() => import('@/pages/challenges/ChallengesPage'), 'ChallengesPage') },
              { path: 'pasaporte', lazy: page(() => import('@/pages/challenges/PassportPage'), 'PassportPage') },
              { path: 'especiales', lazy: page(() => import('@/pages/club/SpecialsPage'), 'SpecialsPage') },
              { path: 'capsulas', lazy: page(() => import('@/pages/club/CapsulesPage'), 'CapsulesPage') },
              { path: 'ciegas', lazy: page(() => import('@/pages/club/BlindReadsPage'), 'BlindReadsPage') },
              { path: 'estadisticas', lazy: page(() => import('@/pages/stats/StatsPage'), 'StatsPage') },
              { path: 'anio', lazy: page(() => import('@/pages/stats/YearPage'), 'YearPage') },
              { path: 'notificaciones', lazy: page(() => import('@/pages/notifications/NotificationsPage'), 'NotificationsPage') },
              { path: 'comunidad', lazy: page(() => import('@/pages/community/CommunityPage'), 'CommunityPage') },
              { path: 'libros', lazy: page(() => import('@/pages/library/LibraryPage'), 'LibraryPage') },
              { path: 'ruleta', lazy: page(() => import('@/pages/library/RoulettePage'), 'RoulettePage') },
              { path: 'libros/nuevo', lazy: page(() => import('@/pages/library/AddBookPage'), 'AddBookPage') },
              { path: 'libros/:id', lazy: page(() => import('@/pages/library/BookPage'), 'BookPage') },
              { path: 'perfil', lazy: page(() => import('@/pages/profile/ProfilePage'), 'ProfilePage') },
              { path: 'chimenea', lazy: page(() => import('@/pages/season/FireplacePage'), 'FireplacePage') },
              { path: 'u/:username', lazy: page(() => import('@/pages/profile/MemberProfilePage'), 'MemberProfilePage') },
            ],
          },
          {
            element: <RequireRole roles={['admin']} />,
            children: [
              {
                path: 'admin',
                element: <AdminLayout />,
                children: [
                  { index: true, lazy: page(() => import('@/pages/admin/MembersPage'), 'MembersPage') },
                  { path: 'anuncios', lazy: page(() => import('@/pages/admin/AnnouncementsPage'), 'AnnouncementsPage') },
                  { path: 'invitaciones', lazy: page(() => import('@/pages/admin/InvitationsPage'), 'InvitationsPage') },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', lazy: page(() => import('@/pages/NotFoundPage'), 'NotFoundPage') },
]

// HydrateFallback: pantalla de carga mientras se descarga la primera página (carga diferida).
export const router = createBrowserRouter([{ HydrateFallback: FullScreenLoader, errorElement: <RouteError />, children: routes }])

// Al cambiar de página es un buen momento para aplicar una versión nueva (no interrumpe lo que se escribe).
let lastPath = router.state.location.pathname
router.subscribe((state) => {
  if (state.navigation.state === 'idle' && state.location.pathname !== lastPath) {
    lastPath = state.location.pathname
    applyUpdateIfPending()
  }
})
