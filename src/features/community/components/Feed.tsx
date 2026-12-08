import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { useMyShelf } from '@/features/library/hooks'
import { useFeed } from '../hooks'
import { PostCard } from './PostCard'
import type { MyBookProgress } from '../spoilers'
import type { PostCategory } from '@/types'

export function Feed({ userId, isStaff, bookId, category, emptyText }: { userId: string; isStaff: boolean; bookId?: string; category?: PostCategory; emptyText?: string }) {
  const feed = useFeed(userId, bookId, category)
  const shelf = useMyShelf(userId)
  const progress = new Map<string, MyBookProgress>((shelf.data ?? []).map((e) => [e.book_id, { status: e.status, current_page: e.current_page }]))
  if (feed.isLoading) return <Spinner />
  if (feed.isError) return <ErrorState onRetry={() => feed.refetch()} />
  const posts = feed.data?.pages.flat() ?? []
  if (posts.length === 0) {
    return <EmptyState title="Aún no hay publicaciones" description={emptyText ?? 'Sé la primera persona en compartir algo con el club.'} />
  }
  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} userId={userId} isStaff={isStaff} mine={post.book_id ? progress.get(post.book_id) : undefined} />
      ))}
      {feed.hasNextPage && (
        <div className="flex justify-center">
          <Button variant="secondary" loading={feed.isFetchingNextPage} onClick={() => feed.fetchNextPage()}>
            Ver más
          </Button>
        </div>
      )}
    </div>
  )
}
