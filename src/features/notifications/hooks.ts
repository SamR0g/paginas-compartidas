import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteAllNotifications, fetchNotifications, fetchUnreadCount, markRead } from './api'

/** Sin Realtime (plan gratuito): se actualiza cada minuto y al volver a la pestaña. */
export const useUnreadCount = (enabled: boolean) =>
  useQuery({ queryKey: ['notifications', 'unread'], queryFn: fetchUnreadCount, enabled, refetchInterval: 60_000, staleTime: 30_000 })

export const useNotifications = () =>
  useQuery({ queryKey: ['notifications', 'list'], queryFn: fetchNotifications, refetchInterval: 60_000 })

export function useMarkRead() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (ids: string[]) => markRead(ids), onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) })
}

export function useClearNotifications(userId: string) {
  const qc = useQueryClient()
  return useMutation({ mutationFn: () => deleteAllNotifications(userId), onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) })
}
