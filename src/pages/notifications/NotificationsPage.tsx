import { Link } from 'react-router-dom'
import { useAuth } from '@/app/providers/AuthProvider'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { describeNotification } from '@/features/notifications/describe'
import { useClearNotifications, useMarkRead, useNotifications } from '@/features/notifications/hooks'
import { PushToggle } from '@/features/push/PushToggle'
import { cn } from '@/utils/cn'
import { timeAgo } from '@/utils/format'

export function NotificationsPage() {
  const { profile } = useAuth()
  const list = useNotifications()
  const mark = useMarkRead()
  const clear = useClearNotifications(profile?.id ?? '')
  if (!profile) return null
  const unreadIds = (list.data ?? []).filter((n) => !n.read_at).map((n) => n.id)

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="w-full">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Notificaciones</p>
            <PushToggle userId={profile.id} />
          </div>
          <h1 className="mt-2 text-4xl sm:text-5xl">Lo que pasa en el club</h1>
        </div>
        {(list.data?.length ?? 0) > 0 && (
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={unreadIds.length === 0} loading={mark.isPending} onClick={() => mark.mutate(unreadIds)}>
              Marcar todas como leídas
            </Button>
            <Button variant="ghost" size="sm" loading={clear.isPending} onClick={() => clear.mutate()}>
              Borrar todas
            </Button>
          </div>
        )}
      </header>

      {list.isLoading ? (
        <Spinner />
      ) : list.isError ? (
        <ErrorState onRetry={() => list.refetch()} />
      ) : list.data?.length === 0 ? (
        <EmptyState title="Todo en calma" description="Aquí verás cuando alguien publique, comente, te dé me gusta o comparta su avance." />
      ) : (
        <ul className="space-y-2">
          {list.data?.map((n) => {
            const { text, to } = describeNotification(n)
            return (
              <li key={n.id}>
                <Link
                  to={to}
                  onClick={() => !n.read_at && mark.mutate([n.id])}
                  className={cn(
                    'flex min-h-14 items-center gap-3 rounded-card border px-4 py-3 transition hover:shadow-soft',
                    n.read_at ? 'border-line bg-surface' : 'border-bronze/40 bg-bronze-soft',
                  )}
                >
                  <span aria-hidden className={cn('size-2 shrink-0 rounded-full', n.read_at ? 'bg-transparent' : 'bg-bronze')} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.95rem]">{text}</span>
                    <span className="block text-xs text-ink-soft">{timeAgo(n.created_at)}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
