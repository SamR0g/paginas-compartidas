import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { compressCover } from '@/utils/image'
import { PAGE_SIZE, addComment, fetchCommentImageUrl, createPost, deleteComment, deletePost, fetchComments, fetchFeed, fetchPostImageUrls, fetchPostLikers, setLike, updatePost, type NewPost, type PostEdit } from './api'
import type { Post, PostCategory } from '@/types'

export const communityKeys = {
  feed: (bookId?: string, category?: PostCategory) => ['feed', bookId ?? 'all', category ?? 'all'] as const,
  comments: (postId: string) => ['comments', postId] as const,
  likers: (postId: string) => ['likers', postId] as const,
}

export function useFeed(userId: string, bookId?: string, category?: PostCategory) {
  return useInfiniteQuery({
    queryKey: communityKeys.feed(bookId, category),
    queryFn: ({ pageParam }) => fetchFeed({ userId, bookId, category, before: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.length === PAGE_SIZE ? last[last.length - 1]?.created_at : undefined),
    staleTime: 20_000,
  })
}

export function useCreatePost(userId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (post: Omit<NewPost, 'images'> & { files?: File[] }) => {
      const { files = [], ...rest } = post
      const images = await Promise.all(files.map((f) => compressCover(f, 1600, 0.82)))
      return createPost(userId, { ...rest, images })
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['feed'] }),
  })
}

export function useDeletePost() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (p: { id: string; image_paths: string[] }) => deletePost(p.id, p.image_paths), onSuccess: () => qc.invalidateQueries({ queryKey: ['feed'] }) })
}

type Feed = InfiniteData<Post[], string | undefined>

/** Me gusta con actualización inmediata; si falla, se vuelve a pedir el estado real. */
export function useToggleLike(userId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ postId, like }: { postId: string; like: boolean }) => setLike(postId, userId, like),
    onMutate: ({ postId, like }) => {
      qc.setQueriesData<Feed>({ queryKey: ['feed'] }, (old) =>
        old && {
          ...old,
          pages: old.pages.map((page) =>
            page.map((p) => (p.id === postId ? { ...p, liked_by_me: like, like_count: Math.max(0, p.like_count + (like ? 1 : -1)) } : p)),
          ),
        },
      )
    },
    onError: () => qc.invalidateQueries({ queryKey: ['feed'] }),
    onSettled: (_d, _e, { postId }) => qc.invalidateQueries({ queryKey: communityKeys.likers(postId) }),
  })
}

export const usePostLikers = (postId: string, enabled: boolean) =>
  useQuery({ queryKey: communityKeys.likers(postId), queryFn: () => fetchPostLikers(postId), enabled, staleTime: 60_000 })

export const useComments = (postId: string, enabled: boolean) =>
  useQuery({ queryKey: communityKeys.comments(postId), queryFn: () => fetchComments(postId), enabled })

export function useAddComment(userId: string, postId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { body: string; image?: File | null }) => (async () => addComment(postId, userId, v.body, v.image ? await compressCover(v.image, 1600, 0.82) : null))(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: communityKeys.comments(postId) })
      void qc.invalidateQueries({ queryKey: ['feed'] })
    },
  })
}

export function useDeleteComment(postId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (c: { id: string; image_path: string | null }) => deleteComment(c.id, c.image_path),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: communityKeys.comments(postId) })
      void qc.invalidateQueries({ queryKey: ['feed'] })
    },
  })
}

export function useUpdatePost(postId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { edit: PostEdit; photos?: { userId: string; keep: string[]; removed: string[]; files: File[] } }) => {
      const photos = v.photos && { ...v.photos, added: await Promise.all(v.photos.files.map((f) => compressCover(f, 1600, 0.82))) }
      return updatePost(postId, v.edit, photos)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['feed'] }),
  })
}

export const useCommentImageUrl = (path: string | null) =>
  useQuery({ queryKey: ['comment-image', path], queryFn: () => fetchCommentImageUrl(path as string), enabled: Boolean(path), staleTime: 50 * 60_000, gcTime: 55 * 60_000 }).data

export const usePostImageUrls = (paths: string[]) =>
  useQuery({ queryKey: ['post-images', ...paths], queryFn: () => fetchPostImageUrls(paths), enabled: paths.length > 0, staleTime: 50 * 60_000, gcTime: 55 * 60_000 }).data
