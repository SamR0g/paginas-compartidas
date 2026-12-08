import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createInvitation, listInvitations, revokeInvitation } from './api'

const KEY = ['invitations'] as const

export function useInvitations() {
  return useQuery({ queryKey: KEY, queryFn: listInvitations })
}

export function useCreateInvitation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: createInvitation,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useRevokeInvitation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: revokeInvitation,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
