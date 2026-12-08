import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { useFeed } from '../hooks'
import { PostCard } from './PostCard'

export function Feed({ userId, isStaff, bookId, emptyText }: { userId: string; isStaff: boolean; bookId?: string; emptyText?: string }) {
  const feed = useFeed(userId, bookId)
  if (feed.isLoading) return <Spinner />
  if (feed.isError) return <ErrorState onRetry={() => feed.refetch()} />
  const posts = feed.data?.pages.flat() ?? []
  if (posts.length === 0) {
    return <EmptyState title="Aún no hay publicaciones" description={emptyText ?? 'Sé la primera persona en compartir algo con el club.'} />
  }
  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} userId={userId} isStaff={isStaff} />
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
