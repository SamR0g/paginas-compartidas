import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteLetter, fetchAttachmentUrl, fetchFireplaces, fetchInbox, fetchMembers, fetchSent, saveFireplace, sendLetter,
  type NewLetter,
} from './api'
import { DEFAULT_DECOR, type FireplaceDecor } from './options'

export const letterKeys = {
  inbox: ['letters', 'inbox'] as const,
  sent: (season: number) => ['letters', 'sent', season] as const,
  members: ['letters', 'members'] as const,
  fireplaces: ['letters', 'fireplaces'] as const,
}

export const useInbox = (enabled = true) =>
  useQuery({ queryKey: letterKeys.inbox, queryFn: fetchInbox, staleTime: 30_000, enabled })

export const useSentLetters = (userId: string, season: number) =>
  useQuery({ queryKey: letterKeys.sent(season), queryFn: () => fetchSent(userId, season), enabled: Boolean(userId), staleTime: 30_000 })

export const useClubMembers = () => useQuery({ queryKey: letterKeys.members, queryFn: fetchMembers, staleTime: 5 * 60_000 })

export const useFireplaces = () => useQuery({ queryKey: letterKeys.fireplaces, queryFn: fetchFireplaces, staleTime: 60_000 })

/** Decoración de una sala (o la de siempre si esa persona no ha personalizado). */
export const decorOf = (all: Record<string, FireplaceDecor> | undefined, userId: string | undefined): FireplaceDecor =>
  (userId && all?.[userId]) || DEFAULT_DECOR

/** Guarda un cambio de la decoración; la sala se actualiza al instante. */
export function useSaveFireplace(userId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: Partial<FireplaceDecor>) => {
      const next = { ...decorOf(qc.getQueryData(letterKeys.fireplaces), userId), ...patch }
      return saveFireplace(userId, next)
    },
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: letterKeys.fireplaces })
      const prev = qc.getQueryData<Record<string, FireplaceDecor>>(letterKeys.fireplaces)
      qc.setQueryData<Record<string, FireplaceDecor>>(letterKeys.fireplaces, (old) => ({ ...(old ?? {}), [userId]: { ...decorOf(old, userId), ...patch } }))
      return { prev }
    },
    onError: (_e, _p, ctx) => { if (ctx?.prev) qc.setQueryData(letterKeys.fireplaces, ctx.prev) },
    onSettled: () => qc.invalidateQueries({ queryKey: letterKeys.fireplaces }),
  })
}

export function useSendLetter(userId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (letter: NewLetter) => sendLetter(userId, letter),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['letters', 'sent'] }),
  })
}

export function useDeleteLetter() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteLetter,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['letters'] }),
  })
}

export function useAttachmentUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ['letters', 'file', path],
    queryFn: () => fetchAttachmentUrl(path as string),
    enabled: Boolean(path),
    staleTime: 50 * 60_000,
    retry: 1,
  }).data
}

/** Reloj que avanza cada `ms` (para la cuenta regresiva). */
export function useNow(ms = 1000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), ms)
    return () => window.clearInterval(id)
  }, [ms])
  return now
}
