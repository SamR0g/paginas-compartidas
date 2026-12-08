import type { ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info } from 'lucide-react'
import { cn } from '@/utils/cn'

type Tone = 'error' | 'success' | 'info'

const styles: Record<Tone, { box: string; Icon: typeof Info }> = {
  error: { box: 'bg-danger-soft text-danger border-danger/30', Icon: AlertCircle },
  success: { box: 'bg-ok-soft text-ok border-ok/30', Icon: CheckCircle2 },
  info: { box: 'bg-bronze-soft text-ink border-bronze/30', Icon: Info },
}

export function Alert({ tone = 'info', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  const { box, Icon } = styles[tone]
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-xl border p-3.5 text-sm', box, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
