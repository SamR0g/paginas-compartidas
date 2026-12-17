import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteLetter, fetchAttachmentUrl, fetchInbox, fetchMembers, fetchSent, fetchStockingColors, saveStockingColor, sendLetter,
  type NewLetter,
} from './api'
import type { StockingColor } from './options'

export const letterKeys = {
  inbox: ['letters', 'inbox'] as const,
  sent: (season: number) => ['letters', 'sent', season] as const,
  members: ['letters', 'members'] as const,
  stockings: ['letters', 'stockings'] as const,
}

export const useInbox = (enabled = true) =>
  useQuery({ queryKey: letterKeys.inbox, queryFn: fetchInbox, staleTime: 30_000, enabled })

export const useSentLetters = (userId: string, season: number) =>
  useQuery({ queryKey: letterKeys.sent(season), queryFn: () => fetchSent(userId, season), enabled: Boolean(userId), staleTime: 30_000 })

export const useClubMembers = () => useQuery({ queryKey: letterKeys.members, queryFn: fetchMembers, staleTime: 5 * 60_000 })

export const useStockingColors = () => useQuery({ queryKey: letterKeys.stockings, queryFn: fetchStockingColors, staleTime: 60_000 })

export function useSaveStockingColor(userId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (color: StockingColor) => saveStockingColor(userId, color),
    onMutate: async (color) => {
      qc.setQueryData<Record<string, StockingColor>>(letterKeys.stockings, (old) => ({ ...(old ?? {}), [userId]: color }))
    },
    onSettled: () => qc.invalidateQueries({ queryKey: letterKeys.stockings }),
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
