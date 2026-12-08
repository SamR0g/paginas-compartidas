import type { ReactNode } from 'react'
import { AlertTriangle, BookOpen } from 'lucide-react'
import { Button } from './Button'

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line px-6 py-12 text-center">
      <BookOpen className="size-8 text-bronze" aria-hidden />
      <h3 className="text-lg">{title}</h3>
      {description && <p className="max-w-sm text-sm text-ink-soft">{description}</p>}
      {action}
    </div>
  )
}

export function ErrorState({
  title = 'No pudimos cargar esto',
  description = 'Revisa tu conexión e intenta de nuevo.',
  onRetry,
}: {
  title?: string
  description?: string
  onRetry?: () => void
}) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card border border-danger/30 bg-danger-soft px-6 py-10 text-center">
      <AlertTriangle className="size-7 text-danger" aria-hidden />
      <h3 className="text-lg text-danger">{title}</h3>
      <p className="max-w-sm text-sm text-ink-soft">{description}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </div>
  )
}
