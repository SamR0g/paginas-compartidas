import { Outlet } from 'react-router-dom'
import { BrandLogo } from '@/components/ui/Brand'
import { OfflineBanner } from '@/components/feedback/OfflineBanner'
import { ThemeToggle } from '@/components/navigation/ThemeToggle'

/** Pantallas sin sesión: panel beige con el logo (escritorio) y tarjeta de formulario a la derecha. Paleta del logo. */
export function AuthLayout() {
  return (
    <div className="login-theme min-h-dvh bg-[#e1e0cc] text-ink dark:bg-paper lg:bg-paper lg:grid lg:grid-cols-[1.05fr_1fr]">
      <OfflineBanner />

      <aside className="relative hidden overflow-hidden bg-[#e1e0cc] p-12 text-[#2b2a27] lg:flex lg:flex-col lg:justify-between">
        <div className="relative flex items-center gap-3">
          <span className="h-px w-8 bg-[#a3232c]" aria-hidden />
          <span className="font-serif text-lg tracking-wide">Páginas Compartidas</span>
        </div>

        <div className="relative my-8 flex justify-center">
          {/* Óvalos concéntricos que hacen eco del sello del logo */}
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[118%] w-[165%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-[#2b2a27]/10" />
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[106%] w-[140%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-[#a3232c]/25" />
          <BrandLogo priority className="login-float relative w-72 rounded-none bg-transparent shadow-none mix-blend-darken" />
        </div>

        <blockquote className="relative max-w-md">
          <p className="font-serif text-3xl leading-tight">
            Cada libro es mejor cuando alguien más también lo está <em className="text-[#a3232c]">leyendo.</em>
          </p>
          <footer className="mt-5 flex items-center gap-3 text-sm tracking-wide text-[#2b2a27]/70">
            <span className="h-px w-8 bg-[#2b2a27]/40" aria-hidden />
            El universo digital de nuestro club de lectura
          </footer>
        </blockquote>
      </aside>

      <div className="relative flex min-h-dvh flex-col">
        <div className="flex items-center justify-between px-5 pt-5 lg:justify-end">
          <span className="lg:hidden" />
          <ThemeToggle />
        </div>
        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-8">
          <BrandLogo priority className="login-rise mx-auto mb-6 w-36 rounded-none bg-transparent shadow-none mix-blend-darken dark:rounded-3xl dark:mix-blend-normal lg:hidden" />
          <div className="login-rise rounded-3xl border border-line bg-surface p-7 shadow-lift sm:p-9" style={{ animationDelay: '0.12s' }}>
            <span className="mb-5 block h-1 w-10 rounded-full bg-forest" aria-hidden />
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
