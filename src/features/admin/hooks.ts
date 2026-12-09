import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createRecoveryToken, deleteMember, listMembers, setMemberRole, setMemberStatus } from './api'
import type { MemberStatus, UserRole } from '@/types'

const KEY = ['members'] as const

export function useMembers() {
  return useQuery({ queryKey: KEY, queryFn: listMembers })
}

export function useSetMemberRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (args: { id: string; role: UserRole }) => setMemberRole(args.id, args.role),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useSetMemberStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (args: { id: string; status: MemberStatus }) => setMemberStatus(args.id, args.status),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteMember() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteMember,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useRecoveryToken() {
  return useMutation({ mutationFn: createRecoveryToken })
}
