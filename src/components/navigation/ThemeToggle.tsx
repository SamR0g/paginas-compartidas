import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/app/providers/ThemeProvider'
import { cn } from '@/utils/cn'

export function ThemeToggle({ className }: { className?: string }) {
  const { resolved, setPreference } = useTheme()
  const toDark = resolved === 'light'
  return (
    <button
      type="button"
      onClick={() => setPreference(toDark ? 'dark' : 'light')}
      aria-label={toDark ? 'Activar modo oscuro' : 'Activar modo claro'}
      className={cn('inline-flex size-11 items-center justify-center rounded-full text-ink-soft transition hover:bg-sunken hover:text-ink', className)}
    >
      {toDark ? <Moon className="size-5" aria-hidden /> : <Sun className="size-5" aria-hidden />}
    </button>
  )
}
