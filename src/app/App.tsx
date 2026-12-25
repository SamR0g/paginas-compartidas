import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { RouterProvider } from 'react-router-dom'
import { AuthProvider } from './providers/AuthProvider'
import { ThemeProvider } from './providers/ThemeProvider'
import { router } from './router'
import { UpdateToast } from './UpdateToast'

export function App() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false },
        },
      }),
  )

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        {/* "user": respeta la preferencia del sistema de reducir movimiento. */}
        <MotionConfig reducedMotion="user">
          <AuthProvider>
            <RouterProvider router={router} />
            <UpdateToast />
          </AuthProvider>
        </MotionConfig>
      </QueryClientProvider>
    </ThemeProvider>
  )
}
