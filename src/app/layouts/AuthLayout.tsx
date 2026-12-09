import { Outlet } from 'react-router-dom'
import { BrandLogo } from '@/components/ui/Brand'
import { OfflineBanner } from '@/components/feedback/OfflineBanner'
import { ThemeToggle } from '@/components/navigation/ThemeToggle'

/** Pantallas sin sesión: panel editorial a la izquierda (escritorio) y formulario a la derecha. */
export function AuthLayout() {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[1.05fr_1fr]">
      <OfflineBanner />
      <aside className="relative hidden overflow-hidden bg-forest p-12 text-forest-ink lg:flex lg:flex-col lg:justify-between">
        <div className="font-serif text-xl">Páginas Compartidas</div>
        <BrandLogo priority className="relative mx-auto w-64 shadow-2xl" />
        <blockquote className="max-w-md">
          <p className="font-serif text-3xl leading-tight">Cada libro es mejor cuando alguien más también lo está leyendo.</p>
          <footer className="mt-6 text-sm tracking-wide opacity-80">El universo digital de nuestro club de lectura</footer>
        </blockquote>
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full border border-bronze/40"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 -left-16 size-[28rem] rounded-full border border-bronze/30"
        />
      </aside>

      <div className="flex min-h-dvh flex-col">
        <div className="flex items-center justify-between px-5 pt-5 lg:justify-end">
          <span className="lg:hidden" />
          <ThemeToggle />
        </div>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10">
          <BrandLogo priority className="mx-auto mb-8 w-40 lg:hidden" />
          <Outlet />
        </main>
      </div>
    </div>
  )
}
