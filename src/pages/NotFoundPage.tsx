import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper px-6">
      <div className="max-w-sm text-center">
        <p className="eyebrow">Error 404</p>
        <h1 className="mt-2 text-4xl">Esta página no existe</h1>
        <p className="mt-3 text-ink-soft">Quizá el enlace cambió o está incompleto.</p>
        <Link to="/" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-forest px-6 font-medium text-forest-ink">
          Ir al inicio
        </Link>
      </div>
    </div>
  )
}
