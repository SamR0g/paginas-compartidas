import { useQuery } from '@tanstack/react-query'
import { fetchClubStats } from './api'

export function useClubStats(year: number) {
  return useQuery({ queryKey: ['club-stats', year], queryFn: () => fetchClubStats(year), staleTime: 60_000 })
}
