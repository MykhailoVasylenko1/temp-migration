import { useState, useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Layout } from '@/components/layout/Layout';
import { useCreateModal } from '@/contexts/CreateModalContext';
import { FeedPost } from '@/components/FeedPost';
import { CommentSection } from '@/components/CommentSection';
import { ChallengeThread } from '@/components/ChallengeThread';
import { CommitConfirmationModal } from '@/components/CommitConfirmationModal';
import { useFeed, useLikePost, useVoteOnPost, useJoinChallenge } from '@/hooks/useFeed';
import { useChallengeThread } from '@/hooks/useChallengeThread';
import { useThreadData } from '@/hooks/useThreadData';
import { useComments } from '@/hooks/useComments';
import { toast } from 'sonner';
import { DoneCard } from '@/components/ui/DoneCard';
import { Loader2 } from 'lucide-react';
import { FeedPost as FeedPostType } from '@/services/feedService';
import { differenceInHours } from 'date-fns';

// Helper component to access useLayout inside Layout context
function ThreadViewContent({
  normalizedThreadData,
  focusPostId,
  handleBackFromThread,
  handleLike,
  handleComment,
  handleVote,
  showCommitModal,
  setShowCommitModal,
  selectedChallenge,
  handleConfirmCommit,
}: {
  normalizedThreadData: any;
  focusPostId: string | null;
  handleBackFromThread: () => void;
  handleLike: (postId: string, isLiked: boolean) => void;
  handleComment: (postId: string) => void;
  handleVote: (postId: string, challengeId: string | undefined, currentVote: boolean | null, verdict: boolean) => void;
  showCommitModal: boolean;
  setShowCommitModal: (open: boolean) => void;
  selectedChallenge: any;
  handleConfirmCommit: (note: string) => Promise<void>;
}) {
  const { openCreateModal } = useCreateModal();
  
  // Determine if we should show "Post Final Proof" or "Add Update"
  const handleAddUpdate = () => {
    const challengeId = normalizedThreadData?.challenge?.id;
    if (!normalizedThreadData?.challenge?.deadline) {
      openCreateModal('update', challengeId);
      return;
    }
    const hoursUntilDeadline = differenceInHours(new Date(normalizedThreadData.challenge.deadline), new Date());
    if (hoursUntilDeadline <= 24 && hoursUntilDeadline > 0) {
      openCreateModal('final_proof', challengeId);
    } else {
      openCreateModal('update', challengeId);
    }
  };

  return (
    <>
      <div className="container max-w-2xl mx-auto px-4">
        <ChallengeThread
          challenge={normalizedThreadData.challenge}
          posts={normalizedThreadData.posts}
          challengePost={normalizedThreadData.challengePost}
          threadOwner={(normalizedThreadData as any).threadOwner}
          focusPostId={focusPostId}
          onBack={handleBackFromThread}
          onLike={(postId) => handleLike(postId, false)}
          onComment={handleComment}
          onVote={(postId, verdict) => {
            const post = normalizedThreadData.challengePost?.id === postId 
              ? normalizedThreadData.challengePost 
              : normalizedThreadData.posts.find((p: any) => p.id === postId);
            handleVote(postId, normalizedThreadData.challenge?.id || '', post?.myVote ?? null, verdict);
          }}
          onAddUpdate={handleAddUpdate}
        />
      </div>
      
      <CommitConfirmationModal
        open={showCommitModal}
        onOpenChange={setShowCommitModal}
        challenge={selectedChallenge as any}
        onConfirm={handleConfirmCommit}
      />
    </>
  );
}

const Index = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: posts, isLoading, error } = useFeed();
  const likePost = useLikePost();
  const voteOnPost = useVoteOnPost();
  const joinChallenge = useJoinChallenge();
  
  const [expandedComments, setExpandedComments] = useState<string | null>(null);
  const [selectedChallenge, setSelectedChallenge] = useState<{
    id: string;
    title: string;
    description: string;
    durationDays: number;
    karmaReward: number;
    proofNote: string;
  } | null>(null);
  const [showCommitModal, setShowCommitModal] = useState(false);
  const [viewingChallengeId, setViewingChallengeId] = useState<string | null>(null);
  const [viewingThreadId, setViewingThreadId] = useState<string | null>(null);
  const [focusPostId, setFocusPostId] = useState<string | null>(null);

  // Handle URL params for deep linking
  useEffect(() => {
    const challengeParam = searchParams.get('challenge');
    const threadParam = searchParams.get('thread');
    const postParam = searchParams.get('post');

    setFocusPostId(postParam);

    if (threadParam) {
      setViewingThreadId(threadParam);
      setViewingChallengeId(null);
    } else if (challengeParam) {
      setViewingChallengeId(challengeParam);
      setViewingThreadId(null);
    } else {
      setViewingChallengeId(null);
      setViewingThreadId(null);
    }
  }, [searchParams]);

  // Fetch challenge thread data (for proposal threads / Type A)
  const { data: challengeThreadData, isLoading: challengeThreadLoading } = useChallengeThread(viewingChallengeId);
  
  // Fetch commitment thread data (for commitment threads / Type B)
  const { data: commitmentThreadData, isLoading: commitmentThreadLoading } = useThreadData(viewingThreadId);
  
  // Fetch comments for expanded post
  const { data: comments } = useComments(expandedComments);

  const handleJoin = useCallback((post: FeedPostType) => {
    if (post.challenge) {
      setSelectedChallenge({
        id: post.challenge.id,
        title: post.challenge.title,
        description: post.challenge.description,
        durationDays: post.challenge.duration_days,
        karmaReward: post.challenge.karma_reward,
        proofNote: '',
      });
      setShowCommitModal(true);
    }
  }, []);

  const handleConfirmCommit = async (commitmentNote: string) => {
    if (!selectedChallenge) return;
    
    try {
      await joinChallenge.mutateAsync({
        challengeId: selectedChallenge.id,
        commitmentNote,
      });
      toast.success('You committed to this challenge! Good luck! 🎯');
      setShowCommitModal(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to join challenge');
    }
  };

  const handleVote = (postId: string, challengeId: string | undefined, currentVote: boolean | null, verdict: boolean) => {
    voteOnPost.mutate({
      postId,
      challengeId,
      verdict,
      currentVote,
    });
    toast.success(verdict ? 'Voted to approve!' : 'Voted to reject');
  };

  const handleLike = (postId: string, isLiked: boolean) => {
    likePost.mutate({ postId, isLiked });
  };

  const handleComment = (postId: string) => {
    setExpandedComments(expandedComments === postId ? null : postId);
  };

  // Navigate to a thread - challenge posts go to challenge view, others go to thread view
  const handleViewThread = (post: FeedPostType) => {
    // Challenge posts should open the challenge thread view
    if (post.post_type === 'challenge') {
      setViewingChallengeId(post.challenge_id);
      setViewingThreadId(null);
      setSearchParams({ challenge: post.challenge_id });
    } else if (post.thread_id) {
      // Update/proof posts go to their commitment thread
      setViewingThreadId(post.thread_id);
      setViewingChallengeId(null);
      setSearchParams({ thread: post.thread_id });
    } else {
      // Fallback to challenge-based thread (for old posts without thread_id)
      setViewingChallengeId(post.challenge_id);
      setViewingThreadId(null);
      setSearchParams({ challenge: post.challenge_id });
    }
  };

  const handleBackFromThread = () => {
    // Simply clear the thread state and URL params - this returns to feed view
    setViewingThreadId(null);
    setViewingChallengeId(null);
    setSearchParams({});
  };

  // Determine which thread data to use and normalize for ChallengeThread component
  const isViewingThread = viewingChallengeId || viewingThreadId;
  const isThreadLoading = challengeThreadLoading || commitmentThreadLoading;
  
  // Normalize thread data from either source for ChallengeThread component
  const normalizedThreadData = useMemo(() => {
    if (viewingChallengeId && challengeThreadData) {
      return challengeThreadData;
    }
    if (viewingThreadId && commitmentThreadData) {
      // Transform commitment thread data to match ChallengeThread format
      return {
        challenge: commitmentThreadData.challenge,
        posts: commitmentThreadData.posts.map(p => ({
          id: p.id,
          user_id: p.user_id,
          challenge_id: p.challenge_id,
          thread_id: p.thread_id,
          post_type: p.post_type,
          content: p.content,
          media_url: p.media_url,
          media_type: p.media_type,
          thumbnail_url: p.thumbnail_url,
          post_status: p.post_status,
          votes_up: p.votes_up,
          votes_down: p.votes_down,
          likes_count: p.likes_count,
          comments_count: p.comments_count,
          voting_deadline: p.voting_deadline,
          created_at: p.created_at,
          updated_at: p.updated_at,
          user: p.user,
          challenge: p.challenge,
          isLiked: p.isLiked,
          myVote: p.myVote,
        })),
        challengePost: commitmentThreadData.challengePost ? {
          ...commitmentThreadData.challengePost,
        } : null,
        // Include thread owner info for commitment threads
        threadOwner: commitmentThreadData.owner,
        threadType: commitmentThreadData.type,
      };
    }
    return null;
  }, [viewingChallengeId, viewingThreadId, challengeThreadData, commitmentThreadData]);

  const handleCommitFromThread = () => {
    if (normalizedThreadData?.challenge) {
      const challenge = normalizedThreadData.challenge;
      setSelectedChallenge({
        id: challenge.id,
        title: challenge.title,
        description: challenge.description,
        durationDays: challenge.duration_days,
        karmaReward: challenge.karma_reward,
        proofNote: challenge.proof_note || '',
      });
      setShowCommitModal(true);
    }
  };

  // Loading state for thread - check FIRST before rendering thread
  if (isViewingThread && isThreadLoading) {
    return (
      <Layout>
        <div className="container max-w-2xl mx-auto px-4 flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </Layout>
    );
  }

  // Thread view - wrapped in a component to use useLayout hook
  if (isViewingThread && normalizedThreadData) {
    return (
      <Layout>
        <ThreadViewContent
          normalizedThreadData={normalizedThreadData}
          focusPostId={focusPostId}
          handleBackFromThread={handleBackFromThread}
          handleLike={handleLike}
          handleComment={handleComment}
          handleVote={handleVote}
          showCommitModal={showCommitModal}
          setShowCommitModal={setShowCommitModal}
          selectedChallenge={selectedChallenge}
          handleConfirmCommit={handleConfirmCommit}
        />
      </Layout>
    );
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="container max-w-2xl mx-auto px-4 flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="container max-w-2xl mx-auto px-4">
          <DoneCard hover={false}>
            <p className="text-center text-muted-foreground py-4">
              {t('feed.loadError')}
            </p>
          </DoneCard>
        </div>
      </Layout>
    );
  }

  // Helper to map API data to component format
  const mapPostToComponent = (post: FeedPostType) => ({
    id: post.id,
    userId: post.user_id,
    user: {
      id: post.user.id,
      username: post.user.username,
      fullName: post.user.full_name,
      avatarUrl: post.user.avatar_url || undefined,
      karma: post.user.karma,
      createdAt: new Date(),
    },
    challengeId: post.challenge_id,
    challenge: post.challenge ? {
      id: post.challenge.id,
      creatorId: post.user_id,
      creator: {
        id: post.user.id,
        username: post.user.username,
        fullName: post.user.full_name,
        avatarUrl: post.user.avatar_url || undefined,
        karma: post.user.karma,
        createdAt: new Date(),
      },
      title: post.challenge.title,
      description: post.challenge.description,
      category: post.challenge.category as any,
      durationDays: post.challenge.duration_days,
      proofNote: post.challenge.proof_note || '',
      status: post.challenge.status as any,
      startCount: post.challenge.start_count,
      successCount: 0,
      votesUp: post.challenge.votes_up,
      votesDown: post.challenge.votes_down,
      isOfficial: false,
      createdAt: new Date(post.created_at),
      deadline: new Date(post.challenge.deadline),
      karmaReward: post.challenge.karma_reward,
    } : undefined,
    postType: post.post_type as any,
    mediaType: post.media_type as any,
    mediaUrl: post.media_url || undefined,
    // Derive imageUrl from media_url when media_type is 'image'
    imageUrl: post.media_type === 'image' ? post.media_url || undefined : undefined,
    content: post.content || undefined,
    postStatus: post.post_status as any,
    votesUp: post.votes_up,
    votesDown: post.votes_down,
    likesCount: post.likes_count,
    commentsCount: post.comments_count,
    isLiked: post.isLiked,
    myVote: post.myVote,
    createdAt: new Date(post.created_at),
    votingDeadline: post.voting_deadline ? new Date(post.voting_deadline) : undefined,
  });

  return (
    <Layout>
      <div className="container max-w-2xl mx-auto px-4">
        {/* Feed Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-1">{t('feed.title')}</h1>
          <p className="text-muted-foreground text-sm">
            {t('feed.subtitle')}
          </p>
        </div>

        {/* Posts Feed */}
        <div className="space-y-4">
          {posts && posts.length > 0 ? (
            posts.map((post) => {
              const mappedPost = mapPostToComponent(post);

              return (
                <div key={post.id}>
                  <FeedPost
                    post={mappedPost as any}
                    onJoin={() => handleJoin(post)}
                    onVote={(verdict) => handleVote(post.id, post.challenge_id, post.myVote ?? null, verdict)}
                    onLike={() => handleLike(post.id, post.isLiked || false)}
                    onComment={() => handleComment(post.id)}
                    onViewThread={() => handleViewThread(post)}
                    onCommit={() => handleJoin(post)}
                    relatedPostsCount={0}
                  />
                  {expandedComments === post.id && (
                    <DoneCard className="mt-0 -mt-1 rounded-t-none border-t-0" hover={false}>
                      <CommentSection
                        postId={post.id}
                        comments={comments || []}
                        showAll
                      />
                    </DoneCard>
                  )}
                </div>
              );
            })
          ) : (
            <DoneCard hover={false}>
              <p className="text-center text-muted-foreground py-8">
                {t('feed.empty')}
              </p>
            </DoneCard>
          )}
        </div>

        {/* Load More */}
        {posts && posts.length > 0 && (
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground">
              {t('feed.endOfFeed')}
            </p>
          </div>
        )}
      </div>

      {/* Commit Confirmation Modal */}
      <CommitConfirmationModal
        open={showCommitModal}
        onOpenChange={setShowCommitModal}
        challenge={selectedChallenge as any}
        onConfirm={handleConfirmCommit}
      />
    </Layout>
  );
};

export default Index;