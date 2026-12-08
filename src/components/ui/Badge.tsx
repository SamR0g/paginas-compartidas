import type { HTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

type Tone = 'neutral' | 'forest' | 'bronze' | 'danger' | 'ok'

const tones: Record<Tone, string> = {
  neutral: 'bg-sunken text-ink-soft',
  forest: 'bg-forest-soft text-forest',
  bronze: 'bg-bronze-soft text-bronze',
  danger: 'bg-danger-soft text-danger',
  ok: 'bg-ok-soft text-ok',
}

export function Badge({
  tone = 'neutral',
  className,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', tones[tone], className)}
      {...rest}
    />
  )
}
