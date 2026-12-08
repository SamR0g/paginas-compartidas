import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

interface FieldShellProps {
  label: string
  hint?: string
  error?: string
  id: string
  children: ReactNode
}

function FieldShell({ label, hint, error, id, children }: FieldShellProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-soft">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

const controlClass =
  'w-full rounded-xl border border-line bg-surface px-4 text-ink placeholder:text-ink-soft/70 transition ' +
  'focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30 disabled:opacity-60 aria-[invalid=true]:border-danger'

interface BaseProps {
  label: string
  hint?: string
  error?: string
}

export const TextField = forwardRef<HTMLInputElement, BaseProps & InputHTMLAttributes<HTMLInputElement>>(
  function TextField({ label, hint, error, className, id, ...rest }, ref) {
    const autoId = useId()
    const fieldId = id ?? autoId
    return (
      <FieldShell label={label} hint={hint} error={error} id={fieldId}>
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
          className={cn(controlClass, 'min-h-11 py-2.5', className)}
          {...rest}
        />
      </FieldShell>
    )
  },
)

export const TextAreaField = forwardRef<HTMLTextAreaElement, BaseProps & TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function TextAreaField({ label, hint, error, className, id, ...rest }, ref) {
    const autoId = useId()
    const fieldId = id ?? autoId
    return (
      <FieldShell label={label} hint={hint} error={error} id={fieldId}>
        <textarea
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
          className={cn(controlClass, 'min-h-28 resize-y py-3', className)}
          {...rest}
        />
      </FieldShell>
    )
  },
)
