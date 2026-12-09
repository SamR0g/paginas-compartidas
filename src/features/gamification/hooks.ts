import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createChallenge, updateChallenge, deleteChallenge, fetchBadges, fetchChallengeProgress, fetchChallenges, fetchMyChallengeIds,
  fetchMonthLogs, fetchProgressDays, fetchStamps, setParticipation, type NewChallenge,
} from './api'

export const useBadges = (userId: string | undefined) =>
  useQuery({ queryKey: ['badges', userId], queryFn: () => fetchBadges(userId as string), enabled: Boolean(userId), staleTime: 60_000 })

export const useChallenges = () => useQuery({ queryKey: ['challenges'], queryFn: fetchChallenges })
export const useMyChallengeIds = (userId: string) =>
  useQuery({ queryKey: ['my-challenges', userId], queryFn: () => fetchMyChallengeIds(userId) })
export const useChallengeProgress = (id: string) =>
  useQuery({ queryKey: ['challenge-progress', id], queryFn: () => fetchChallengeProgress(id), staleTime: 30_000 })
export const useStamps = (userId: string) => useQuery({ queryKey: ['stamps', userId], queryFn: () => fetchStamps(userId) })
export const useProgressDays = (userId: string) =>
  useQuery({ queryKey: ['progress-days', userId], queryFn: () => fetchProgressDays(userId) })

export function useCreateChallenge(userId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (c: NewChallenge) => createChallenge(userId, c),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['challenges'] }),
  })
}

export function useDeleteChallenge() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: string) => deleteChallenge(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['challenges'] }) })
}

export function useParticipation(userId: string, challengeId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (join: boolean) => setParticipation(challengeId, userId, join),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['my-challenges', userId] })
      void qc.invalidateQueries({ queryKey: ['challenge-progress', challengeId] })
    },
  })
}

export const useMonthLogs = (userId: string, year: number, month: number) =>
  useQuery({ queryKey: ['month-logs', userId, year, month], queryFn: () => fetchMonthLogs(userId, year, month) })

export function useUpdateChallenge(id: string) {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (c: NewChallenge) => updateChallenge(id, c), onSuccess: () => qc.invalidateQueries({ queryKey: ['challenges'] }) })
}
