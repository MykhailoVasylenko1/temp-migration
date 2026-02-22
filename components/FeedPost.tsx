import { ChallengeCard } from '@/components/ChallengeCard';
import { UpdateCard } from '@/components/UpdateCard';
import { Post } from '@/types';

interface FeedPostProps {
  post: Post;
  onJoin?: () => void;
  onVote?: (verdict: boolean) => void;
  onLike?: () => void;
  onComment?: () => void;
  onChallengeClick?: () => void;
  onViewThread?: () => void;
  onCommit?: () => void; // Handler for commit CTA in challenge info section
  relatedPostsCount?: number;
}

export function FeedPost({
  post,
  onJoin,
  onVote,
  onLike,
  onComment,
  onChallengeClick,
  onViewThread,
  onCommit,
  relatedPostsCount = 0,
}: FeedPostProps) {
  if (post.postType === 'challenge') {
    return (
      <ChallengeCard
        post={post}
        onJoin={onJoin}
        onVote={onVote}
        onLike={onLike}
        onComment={onComment}
        onViewThread={onViewThread}
        relatedPostsCount={relatedPostsCount}
      />
    );
  }

  return (
    <UpdateCard
      post={post}
      onLike={onLike}
      onComment={onComment}
      onChallengeClick={onChallengeClick}
      onViewThread={onViewThread}
      onCommit={onCommit}
      relatedPostsCount={relatedPostsCount}
      showChallengeInfo={true} // Show challenge info in Feed view
    />
  );
}
