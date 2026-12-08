import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAvatarUrl, fetchProfile, fetchProfileByUsername, replaceAvatar, updateProfile } from './api'
import type { ProfileFormValues } from './schema'
import { compressImage } from '@/utils/image'
import type { Profile } from '@/types'

export const profileKeys = {
  byId: (id: string) => ['profile', id] as const,
  byUsername: (username: string) => ['profile', 'username', username] as const,
  avatar: (path: string) => ['avatar', path] as const,
}

export function useProfileById(id: string | undefined) {
  return useQuery({
    queryKey: profileKeys.byId(id ?? ''),
    queryFn: () => fetchProfile(id as string),
    enabled: Boolean(id),
    staleTime: 60_000,
  })
}

export function useProfileByUsername(username: string | undefined) {
  return useQuery({
    queryKey: profileKeys.byUsername(username ?? ''),
    queryFn: () => fetchProfileByUsername(username as string),
    enabled: Boolean(username),
  })
}

/** URL firmada del avatar; se renueva antes de que expire (1 h). */
export function useAvatarUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: profileKeys.avatar(path ?? ''),
    queryFn: () => fetchAvatarUrl(path as string),
    enabled: Boolean(path),
    staleTime: 50 * 60_000,
    gcTime: 55 * 60_000,
    retry: 1,
  }).data
}

export function useUpdateProfile(userId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (args: { values: ProfileFormValues; finishOnboarding?: boolean }) =>
      updateProfile(userId, args.values, { finishOnboarding: args.finishOnboarding }),
    onSuccess: (profile: Profile) => {
      qc.setQueryData(profileKeys.byId(userId), profile)
    },
  })
}

export function useUploadAvatar(userId: string, previousPath: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (file: File) => replaceAvatar(userId, await compressImage(file), previousPath),
    onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.byId(userId) }),
  })
}
