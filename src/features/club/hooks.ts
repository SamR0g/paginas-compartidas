import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  castVote, createAnnouncement, fetchAnnouncementImageUrl, updateMeeting, updateAnnouncement, updatePoll, type PollEdit, fetchRecentPhotos, createCapsule, deleteCapsule, fetchCapsules, createBlindRead, deleteBlindRead, fetchBlindReads, deleteMeetingPhoto, fetchMeetingPhotos, fetchPhotoUrl, uploadMeetingPhoto, type MeetingPhoto, createMeeting, createPoll, deleteAnnouncement, deleteMeeting, deletePoll,
  fetchAnnouncements, fetchAttendees, fetchMeetings, fetchMyVotes, fetchPolls, fetchReadingNow, fetchResults,
  setAttendance, setMeetingCancelled, type NewMeeting, type NewPoll,
} from './api'
import { compressCover } from '@/utils/image'
import type { AttendanceStatus } from '@/types'

export const useAnnouncements = (limit = 20) => useQuery({ queryKey: ['announcements', limit], queryFn: () => fetchAnnouncements(limit), staleTime: 30_000 })
export const useMeetings = () => useQuery({ queryKey: ['meetings'], queryFn: fetchMeetings, staleTime: 30_000 })
export const useAttendees = (ids: string[]) =>
  useQuery({ queryKey: ['attendees', [...ids].sort().join(',')], queryFn: () => fetchAttendees(ids), enabled: ids.length > 0 })
export const usePolls = () => useQuery({ queryKey: ['polls'], queryFn: fetchPolls, staleTime: 30_000 })
export const usePollResults = (id: string) => useQuery({ queryKey: ['poll-results', id], queryFn: () => fetchResults(id), staleTime: 15_000 })
export const useMyVotes = (userId: string) => useQuery({ queryKey: ['my-votes', userId], queryFn: () => fetchMyVotes(userId) })
export const useReadingNow = () => useQuery({ queryKey: ['reading-now'], queryFn: fetchReadingNow, staleTime: 60_000 })

function useInvalidate(...keys: string[]) {
  const qc = useQueryClient()
  return () => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: [k] })))
}

export function useCreateAnnouncement(userId: string) {
  const done = useInvalidate('announcements')
  return useMutation({ mutationFn: async (a: { title: string; body: string | null; pinned: boolean; file?: File | null }) => {
      const { file, ...rest } = a
      return createAnnouncement(userId, { ...rest, image: file ? await compressCover(file, 1600, 0.82) : null })
    },
    onSuccess: done,
  })
}
export function useDeleteAnnouncement() {
  const done = useInvalidate('announcements')
  return useMutation({ mutationFn: (a: { id: string; image_path: string | null }) => deleteAnnouncement(a.id, a.image_path), onSuccess: done })
}
export function useCreateMeeting(userId: string) {
  const done = useInvalidate('meetings')
  return useMutation({ mutationFn: (m: NewMeeting) => createMeeting(userId, m), onSuccess: done })
}
export function useCancelMeeting() {
  const done = useInvalidate('meetings')
  return useMutation({ mutationFn: (a: { id: string; cancelled: boolean }) => setMeetingCancelled(a.id, a.cancelled), onSuccess: done })
}
export function useDeleteMeeting() {
  const done = useInvalidate('meetings', 'attendees')
  return useMutation({ mutationFn: (id: string) => deleteMeeting(id), onSuccess: done })
}
export function useAttendance(userId: string, meetingId: string) {
  const done = useInvalidate('attendees')
  return useMutation({ mutationFn: (status: AttendanceStatus | null) => setAttendance(meetingId, userId, status), onSuccess: done })
}
export function useCreatePoll(userId: string) {
  const done = useInvalidate('polls')
  return useMutation({ mutationFn: (p: NewPoll) => createPoll(userId, p), onSuccess: done })
}
export function useDeletePoll() {
  const done = useInvalidate('polls')
  return useMutation({ mutationFn: (id: string) => deletePoll(id), onSuccess: done })
}
export function useVote(userId: string, pollId: string) {
  const done = useInvalidate('poll-results', 'my-votes')
  return useMutation({
    mutationFn: (a: { optionId: string; hadVote: boolean }) => castVote(pollId, a.optionId, userId, a.hadVote),
    onSuccess: done,
  })
}

export const useMeetingPhotos = (ids: string[]) =>
  useQuery({ queryKey: ['meeting-photos', [...ids].sort().join(',')], queryFn: () => fetchMeetingPhotos(ids), enabled: ids.length > 0 })
export const usePhotoUrl = (path: string) =>
  useQuery({ queryKey: ['photo-url', path], queryFn: () => fetchPhotoUrl(path), staleTime: 50 * 60_000, gcTime: 55 * 60_000 }).data
export function useUploadPhotos(userId: string, meetingId: string) {
  const done = useInvalidate('meeting-photos')
  return useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) await uploadMeetingPhoto(meetingId, userId, await compressCover(file, 1600, 0.82))
    },
    onSuccess: done,
  })
}
export function useDeletePhoto() {
  const done = useInvalidate('meeting-photos')
  return useMutation({ mutationFn: (p: MeetingPhoto) => deleteMeetingPhoto(p), onSuccess: done })
}

export const useBlindReads = () => useQuery({ queryKey: ['blind-reads'], queryFn: fetchBlindReads, staleTime: 30_000 })
export function useCreateBlindRead(userId: string) {
  const done = useInvalidate('blind-reads')
  return useMutation({ mutationFn: (v: { book_id: string; hint: string; reveal_at: string }) => createBlindRead(userId, v), onSuccess: done })
}
export function useDeleteBlindRead() {
  const done = useInvalidate('blind-reads')
  return useMutation({ mutationFn: (id: string) => deleteBlindRead(id), onSuccess: done })
}

export const useCapsules = () => useQuery({ queryKey: ['capsules'], queryFn: fetchCapsules, staleTime: 30_000 })
export function useCreateCapsule(userId: string) {
  const done = useInvalidate('capsules')
  return useMutation({ mutationFn: (v: { body: string; open_at: string; for_club: boolean }) => createCapsule(userId, v), onSuccess: done })
}
export function useDeleteCapsule() {
  const done = useInvalidate('capsules')
  return useMutation({ mutationFn: (id: string) => deleteCapsule(id), onSuccess: done })
}

export const useRecentPhotos = () => useQuery({ queryKey: ['meeting-photos', 'recent'], queryFn: () => fetchRecentPhotos(), staleTime: 30_000 })

export function useUpdateMeeting(id: string) {
  const done = useInvalidate('meetings')
  return useMutation({ mutationFn: (m: NewMeeting) => updateMeeting(id, m), onSuccess: done })
}
export function useUpdateAnnouncement(id: string, userId: string, oldPath: string | null) {
  const done = useInvalidate('announcements')
  return useMutation({
    mutationFn: async (a: { title: string; body: string | null; pinned: boolean; file?: File | null; removeImage?: boolean }) => {
      const { file, ...rest } = a
      return updateAnnouncement(id, userId, { ...rest, image: file ? await compressCover(file, 1600, 0.82) : null }, oldPath)
    },
    onSuccess: done,
  })
}
export function useUpdatePoll(id: string) {
  const done = useInvalidate('polls', 'poll-results')
  return useMutation({ mutationFn: (p: PollEdit) => updatePoll(id, p), onSuccess: done })
}

export const useAnnouncementImageUrl = (path: string | null) =>
  useQuery({ queryKey: ['announcement-image', path], queryFn: () => fetchAnnouncementImageUrl(path as string), enabled: Boolean(path), staleTime: 50 * 60_000, gcTime: 55 * 60_000 }).data
