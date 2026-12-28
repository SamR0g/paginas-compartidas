import { supabase } from '@/integrations/supabase/client'
import { imageExt, imageType } from '@/utils/image'
import type { Post, PostCategory, PostComment, PostKind } from '@/types'

export const PAGE_SIZE = 15

const POST_SELECT =
  'id, author_id, book_id, kind, body, rating, has_spoiler, category, spoiler_page, meeting_id, image_paths, created_at, updated_at, ' +
  'author:profiles!author_id(id, full_name, username, avatar_path), book:books!book_id(id, title, cover_url), ' +
  'likes:post_likes(count), comments:post_comments(count)'

interface RawPost extends Omit<Post, 'like_count' | 'comment_count' | 'liked_by_me'> {
  likes: { count: number }[]
  comments: { count: number }[]
}

export async function fetchFeed(opts: { userId: string; bookId?: string; category?: PostCategory; before?: string }): Promise<Post[]> {
  let query = supabase.from('posts').select(POST_SELECT).order('created_at', { ascending: false }).limit(PAGE_SIZE)
  if (opts.bookId) query = query.eq('book_id', opts.bookId)
  if (opts.category) query = query.eq('category', opts.category)
  if (opts.before) query = query.lt('created_at', opts.before)
  const { data, error } = await query
  if (error) throw error
  const rows = data as unknown as RawPost[]
  if (rows.length === 0) return []

  const { data: mine, error: likesError } = await supabase
    .from('post_likes')
    .select('post_id')
    .eq('user_id', opts.userId)
    .in('post_id', rows.map((r) => r.id))
  if (likesError) throw likesError
  const liked = new Set((mine ?? []).map((l) => l.post_id as string))

  return rows.map(({ likes, comments, ...post }) => ({
    ...post,
    like_count: likes[0]?.count ?? 0,
    comment_count: comments[0]?.count ?? 0,
    liked_by_me: liked.has(post.id),
  }))
}

export interface NewPost {
  kind: PostKind
  body: string
  book_id: string | null
  rating: number | null
  has_spoiler: boolean
  category: PostCategory
  spoiler_page: number | null
  /** Fotos ya comprimidas (hasta 4). */
  images?: Blob[]
}

const POST_IMAGES = 'post-images'

export async function createPost(authorId: string, { images = [], ...post }: NewPost): Promise<void> {
  const uploaded: string[] = []
  try {
    for (const img of images) {
      const path = `${authorId}/${crypto.randomUUID()}.${imageExt(img)}`
      const { error: upErr } = await supabase.storage.from(POST_IMAGES).upload(path, img, { contentType: imageType(img), upsert: false })
      if (upErr) throw upErr
      uploaded.push(path)
    }
    const { error } = await supabase.from('posts').insert({ ...post, image_paths: uploaded, author_id: authorId })
    if (error) throw error
  } catch (err) {
    if (uploaded.length) await supabase.storage.from(POST_IMAGES).remove(uploaded)
    throw err
  }
}

export async function deletePost(id: string, imagePaths: string[] = []): Promise<void> {
  const { error } = await supabase.from('posts').delete().eq('id', id)
  if (error) throw error
  if (imagePaths.length) await supabase.storage.from(POST_IMAGES).remove(imagePaths)
}

export async function fetchPostImageUrls(paths: string[]): Promise<string[]> {
  const { data, error } = await supabase.storage.from(POST_IMAGES).createSignedUrls(paths, 60 * 60)
  if (error || !data) throw error ?? new Error('No se pudieron firmar las imágenes')
  return data.map((d) => d.signedUrl ?? '')
}

export async function setLike(postId: string, userId: string, like: boolean): Promise<void> {
  if (like) {
    const { error } = await supabase.from('post_likes').insert({ post_id: postId, user_id: userId })
    // 23505: ya estaba marcado (doble toque); el resultado deseado ya se cumple.
    if (error && error.code !== '23505') throw error
  } else {
    const { error } = await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', userId)
    if (error) throw error
  }
}

export interface PostLiker {
  created_at: string
  user: { id: string; full_name: string; username: string | null; avatar_path: string | null } | null
}

/** Quién le dio me gusta a una publicación (lo más reciente primero). */
export async function fetchPostLikers(postId: string): Promise<PostLiker[]> {
  const { data, error } = await supabase
    .from('post_likes')
    .select('created_at, user:profiles!user_id(id, full_name, username, avatar_path)')
    .eq('post_id', postId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as unknown as PostLiker[]
}

export async function fetchComments(postId: string): Promise<PostComment[]> {
  const { data, error } = await supabase
    .from('post_comments')
    .select('id, post_id, author_id, body, image_path, created_at, parent_id, author:profiles!author_id(id, full_name, username, avatar_path), likes:post_comment_likes(created_at, user:profiles!user_id(id, full_name, username, avatar_path))')
    .eq('post_id', postId)
    .order('created_at', { ascending: true })
    .limit(200)
  if (error) throw error
  return data as unknown as PostComment[]
}

/** Comenta con texto, imagen o ambos. La imagen (ya comprimida) va al bucket privado en la carpeta de quien comenta. */
export async function addComment(postId: string, authorId: string, body: string, image?: Blob | null, parentId?: string | null): Promise<void> {
  let image_path: string | null = null
  if (image) {
    image_path = `${authorId}/${crypto.randomUUID()}.${imageExt(image)}`
    const { error: upErr } = await supabase.storage.from('comment-images').upload(image_path, image, { contentType: imageType(image), upsert: false })
    if (upErr) throw upErr
  }
  const { error } = await supabase.from('post_comments').insert({ post_id: postId, author_id: authorId, body, image_path, parent_id: parentId ?? null })
  if (error) {
    if (image_path) await supabase.storage.from('comment-images').remove([image_path])
    throw error
  }
}

export async function setCommentLike(commentId: string, userId: string, liked: boolean): Promise<void> {
  const { error } = liked
    ? await supabase.from('post_comment_likes').insert({ comment_id: commentId, user_id: userId })
    : await supabase.from('post_comment_likes').delete().eq('comment_id', commentId).eq('user_id', userId)
  if (error && error.code !== '23505') throw error
}

export async function deleteComment(id: string, imagePath?: string | null): Promise<void> {
  const { error } = await supabase.from('post_comments').delete().eq('id', id)
  if (error) throw error
  if (imagePath) await supabase.storage.from('comment-images').remove([imagePath])
}

export async function fetchCommentImageUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('comment-images').createSignedUrl(path, 60 * 60)
  if (error || !data) throw error ?? new Error('No se pudo firmar la imagen')
  return data.signedUrl
}

export interface PostEdit {
  body: string
  rating: number | null
  has_spoiler: boolean
  category: PostCategory
  spoiler_page: number | null
}

/** Solo el autor puede editar (lo exige la base de datos). El libro y el tipo no cambian. */
export async function updatePost(
  id: string,
  edit: PostEdit,
  photos?: { userId: string; keep: string[]; removed: string[]; added: Blob[] },
): Promise<void> {
  const patch: Record<string, unknown> = { ...edit }
  const uploaded: string[] = []
  try {
    if (photos) {
      for (const img of photos.added) {
        const path = `${photos.userId}/${crypto.randomUUID()}.${imageExt(img)}`
        const { error: upErr } = await supabase.storage.from(POST_IMAGES).upload(path, img, { contentType: imageType(img), upsert: false })
        if (upErr) throw upErr
        uploaded.push(path)
      }
      patch.image_paths = [...photos.keep, ...uploaded]
    }
    const { error } = await supabase.from('posts').update(patch).eq('id', id)
    if (error) throw error
  } catch (err) {
    if (uploaded.length) await supabase.storage.from(POST_IMAGES).remove(uploaded)
    throw err
  }
  if (photos?.removed.length) await supabase.storage.from(POST_IMAGES).remove(photos.removed)
}
