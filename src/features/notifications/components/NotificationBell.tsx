import { Bell } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useUnreadCount } from '../hooks'
import { cn } from '@/utils/cn'

export function NotificationBell({ className }: { className?: string }) {
  const unread = useUnreadCount(true).data ?? 0
  return (
    <NavLink
      to="/notificaciones"
      aria-label={unread > 0 ? `Notificaciones, ${unread} sin leer` : 'Notificaciones'}
      className={cn('relative grid size-11 place-items-center rounded-full text-ink-soft transition hover:bg-sunken hover:text-ink', className)}
    >
      <Bell className="size-5" aria-hidden />
      {unread > 0 && (
        <span aria-hidden className="absolute right-1.5 top-1.5 grid min-w-[1.1rem] place-items-center rounded-full bg-danger px-1 text-[0.65rem] font-semibold leading-[1.1rem] text-white">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </NavLink>
  )
}
