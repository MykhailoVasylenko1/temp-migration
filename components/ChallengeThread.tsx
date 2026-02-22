import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { DoneCard } from '@/components/ui/DoneCard';
import { ClickableAvatar } from '@/components/ClickableAvatar';
import { ClickableUsername } from '@/components/ClickableUsername';
import { LikeButton } from '@/components/LikeButton';
import { CommentButton } from '@/components/CommentButton';
import { CommentSection } from '@/components/CommentSection';
import { CategoryBadge } from '@/components/CategoryBadge';
import { StatusBadge } from '@/components/StatusBadge';
import { VoteButtons } from '@/components/VoteButtons';
import { CommitConfirmationModal } from '@/components/CommitConfirmationModal';
import { DeadlineIndicator } from '@/components/DeadlineIndicator';
import { formatDistanceToNow, format } from 'date-fns';
import { uk, enUS } from 'date-fns/locale';
import { CheckCircle2, XCircle, Shield } from 'lucide-react';

// Parse system message to extract meaningful content (same as UpdateCard)
function parseSystemMessage(content: string, t: (key: string, opts?: any) => string): { type: 'approved' | 'rejected' | 'info'; title: string; description: string } | null {
  if (!content) return null;
  
  const lower = content.toLowerCase();
  
  // Helper to extract challenge name from quotes (supports regular and smart quotes)
  const extractName = (text: string): string => {
    const match = text.match(/["""]([^"""]+)["""]/);
    return match ? match[1] : 'This challenge';
  };
  
  if (lower.includes('challenge failed') || (lower.includes('did not submit') && lower.includes('deadline'))) {
    return {
      type: 'rejected',
      title: t('thread.challengeFailed'),
      description: t('thread.challengeFailedDesc', { name: extractName(content) })
    };
  }
  
  if (lower.includes('challenge') && (lower.includes('invalid') || lower.includes('rejected') || lower.includes('not valid'))) {
    return {
      type: 'rejected',
      title: t('thread.communityDeclined'),
      description: t('thread.communityDeclinedDesc', { name: extractName(content) })
    };
  }
  
  // Challenge completed (check before generic "approved" to avoid false match)
  if (lower.includes('challenge completed') || lower.includes('successfully completed') ||
      (lower.includes('proof') && lower.includes('verified') && lower.includes('completed'))) {
    const karmaMatch = content.match(/\+(\d+)\s*karma/i);
    const karma = karmaMatch ? karmaMatch[1] : '';
    return {
      type: 'approved',
      title: t('thread.challengeCompleted'),
      description: `The community verified the proof for "${extractName(content)}". Challenge successfully completed${karma ? ` — +${karma} karma earned!` : '!'}`
    };
  }
  
  if (lower.includes('challenge') && (lower.includes('valid') || lower.includes('approved'))) {
    return {
      type: 'approved',
      title: t('thread.communityApproved'),
      description: t('thread.communityApprovedDesc', { name: extractName(content) })
    };
  }
  
  if (lower.includes('proof') && (lower.includes('invalid') || lower.includes('rejected') || lower.includes('not valid'))) {
    return {
      type: 'rejected',
      title: t('thread.proofNotVerified'),
      description: t('thread.proofNotVerifiedDesc')
    };
  }
  
  if (lower.includes('proof') && (lower.includes('valid') || lower.includes('approved'))) {
    return {
      type: 'approved',
      title: t('thread.challengeCompleted'),
      description: t('thread.challengeCompletedDesc')
    };
  }
  
  if (lower.includes('voting result')) {
    return {
      type: 'info',
      title: t('thread.votingComplete'),
      description: t('thread.votingCompleteDesc')
    };
  }
  
  return null;
}
import { Calendar, Trophy, Users, ArrowLeft, Vote, Clock, Plus, Send, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getSafeVideoEmbedUrl } from '@/lib/videoValidation';
import { ChallengeCategory, ChallengeStatus } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { useJoinChallenge, useLikePost } from '@/hooks/useFeed';
import { useComments } from '@/hooks/useComments';
import { supabase } from '@/lib/supabaseClient';
import { toast } from 'sonner';

// Flexible interface that works with both mock data and API data
interface ThreadChallenge {
  id: string;
  title: string;
  description: string;
  category: ChallengeCategory | string;
  duration_days?: number;
  durationDays?: number;
  karma_reward?: number;
  karmaReward?: number;
  deadline: string | Date;
  status: ChallengeStatus | string;
  start_count?: number;
  startCount?: number;
  votes_up?: number;
  votes_down?: number;
  proof_note?: string | null;
  proofNote?: string;
  created_at?: string;
  createdAt?: Date;
  voting_ends_at?: string;
  creator?: {
    id: string;
    username: string;
    full_name?: string;
    fullName?: string;
    avatar_url?: string | null;
    avatarUrl?: string;
  };
  creatorId?: string;
}

interface ThreadPost {
  id: string;
  user_id?: string;
  userId?: string;
  post_type?: string;
  postType?: string;
  content?: string | null;
  media_url?: string | null;
  mediaUrl?: string;
  media_type?: string;
  mediaType?: string;
  image_url?: string | null;
  imageUrl?: string;
  likes_count?: number;
  likesCount?: number;
  comments_count?: number;
  commentsCount?: number;
  votes_up?: number;
  votes_down?: number;
  post_status?: string;
  voting_deadline?: string | null;
  created_at?: string;
  createdAt?: Date;
  isLiked?: boolean;
  myVote?: boolean | null;
  user?: {
    id: string;
    username: string;
    full_name?: string;
    fullName?: string;
    avatar_url?: string | null;
    avatarUrl?: string;
  };
}

interface ThreadOwner {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
}

interface ChallengeThreadProps {
  challenge: ThreadChallenge;
  posts: ThreadPost[];
  challengePost?: ThreadPost | null; // The main challenge post with vote counts and user's vote
  commitmentNote?: string;
  threadOwner?: ThreadOwner | null; // For commitment threads, this is the person who committed
  threadEndsAt?: string | null; // The user's personal deadline (when they must submit final proof)
  focusPostId?: string | null; // Optional: scroll to & highlight a specific post
  onBack: () => void;
  onLike?: (postId: string) => void;
  onComment?: (postId: string) => void;
  onVote?: (postId: string, verdict: boolean) => void;
  onAddUpdate?: (mode: 'update' | 'final_proof') => void; // Handler for Add Update CTA with mode
}

// Parse commitment message to extract challenge name and note
function parseCommitmentContent(content: string): { challengeName: string; note: string | null } | null {
  if (!content) return null;
  
  // New format: COMMITMENT:challenge_title:optional_note
  if (content.startsWith('COMMITMENT:')) {
    const parts = content.substring(11).split(':');
    return {
      challengeName: parts[0] || '',
      note: parts[1] || null
    };
  }
  
  // Legacy format: System: New Challenger 🎯 "Challenge Name" — "optional note"
  const systemMatch = content.match(/System: New Challenger.*?[""]([^""]+)[""](?:\s*—\s*[""]([^""]+)[""])?/i);
  if (systemMatch) {
    return {
      challengeName: systemMatch[1],
      note: systemMatch[2] || null
    };
  }
  
  // Legacy format: I just committed to "Challenge Name" "optional note"
  const legacyMatch = content.match(/committed to [""]([^""]+)[""](?:\s*[""]([^""]+)[""])?/i);
  if (legacyMatch) {
    return {
      challengeName: legacyMatch[1],
      note: legacyMatch[2] || null
    };
  }
  return null;
}

// Helper component to fetch and display comments for a single post
function PostComments({ postId }: { postId: string }) {
  const { data: comments = [] } = useComments(postId);
  
  return (
    <CommentSection postId={postId} comments={comments} showAll />
  );
}

export function ChallengeThread({
  challenge,
  posts,
  challengePost,
  commitmentNote,
  threadOwner,
  threadEndsAt,
  focusPostId,
  onBack,
  onLike,
  onComment,
  onVote,
  onAddUpdate,
}: ChallengeThreadProps) {
  const { t, i18n } = useTranslation();
  const { profile } = useAuth();
  const joinChallenge = useJoinChallenge();
  const likePost = useLikePost();
  const dateLocale = i18n.language === 'uk' ? uk : enUS;
  const [showCommitModal, setShowCommitModal] = useState(false);
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
  const [hasActiveCommitment, setHasActiveCommitment] = useState(false);

  // Check if user has an active commitment to this challenge
  useEffect(() => {
    async function checkCommitment() {
      if (!profile || !challenge?.id) {
        setHasActiveCommitment(false);
        return;
      }
      
      // Check for active commitment (not finished yet)
      const { data } = await supabase
        .from('user_progress')
        .select('id, status')
        .eq('user_id', profile.id)
        .eq('challenge_id', challenge.id)
        .in('status', ['started', 'pending_review']) // Active commitments
        .maybeSingle();
      
      setHasActiveCommitment(!!data);
    }
    
    checkCommitment();
  }, [profile, challenge?.id]);

  // If we arrived here from a notification (like/comment), scroll to the exact post.
  useEffect(() => {
    if (!focusPostId) return;

    // Wait a tick so layout is stable.
    requestAnimationFrame(() => {
      const el = document.getElementById(`post-${focusPostId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [focusPostId, challengePost?.id, posts.length]);

  // Normalize data to handle both formats
  const durationDays = challenge.duration_days ?? challenge.durationDays ?? 0;
  const karmaReward = challenge.karma_reward ?? challenge.karmaReward ?? 0;
  const startCount = challenge.start_count ?? challenge.startCount ?? 0;
  const proofNote = challenge.proof_note ?? challenge.proofNote ?? '';
  const createdAt = challenge.created_at ?? challenge.createdAt;
  const creatorId = challenge.creator?.id ?? challenge.creatorId ?? '';
  const creatorName = challenge.creator?.full_name ?? challenge.creator?.fullName ?? 'Unknown';
  const creatorUsername = challenge.creator?.username ?? 'unknown';
  const creatorAvatar = challenge.creator?.avatar_url ?? challenge.creator?.avatarUrl;
  const isPending = challenge.status === 'pending';
  const isActive = challenge.status === 'active';
  const isRejected = challenge.status === 'rejected';
  
  // Check if voting ended with rejection (more downvotes than upvotes OR explicitly rejected status)
  const votingEndsAt = challenge.voting_ends_at;
  const votingEnded = votingEndsAt && new Date(votingEndsAt) < new Date();
  const challengeVotesUpRaw = challengePost?.votes_up ?? challenge.votes_up ?? 0;
  const challengeVotesDownRaw = challengePost?.votes_down ?? challenge.votes_down ?? 0;
  const wasRejectedByVoting = votingEnded && challengeVotesDownRaw > challengeVotesUpRaw;
  
  // A challenge is commitable only if it's active AND not rejected by voting
  const isCommitable = isActive && !wasRejectedByVoting && !isRejected;
  
  // Thread author: For commitment threads, use threadOwner; otherwise use challenge creator
  const threadAuthorId = threadOwner?.id ?? creatorId;
  const threadAuthorName = threadOwner?.full_name ?? creatorName;
  const threadAuthorUsername = threadOwner?.username ?? creatorUsername;
  const threadAuthorAvatar = threadOwner?.avatar_url ?? creatorAvatar;
  
  // Use votes from the challenge POST (not the challenge table) - this is where votes are actually stored
  const challengeVotesUp = challengePost?.votes_up ?? challenge.votes_up ?? 0;
  const challengeVotesDown = challengePost?.votes_down ?? challenge.votes_down ?? 0;
  const challengePostMyVote = challengePost?.myVote ?? null;

  // Posts are already filtered by thread_id at the database level
  // Sort posts by date (oldest first for timeline)
  const sortedPosts = [...posts].sort((a, b) => {
    const dateA = new Date(a.created_at ?? a.createdAt ?? 0).getTime();
    const dateB = new Date(b.created_at ?? b.createdAt ?? 0).getTime();
    return dateA - dateB;
  });

  const handleConfirmCommit = async (note: string) => {
    try {
      await joinChallenge.mutateAsync({
        challengeId: challenge.id,
        commitmentNote: note,
      });
      toast.success('You committed to this challenge! Good luck! 🎯');
      setShowCommitModal(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to join challenge');
    }
  };

  const toggleComments = (postId: string) => {
    setExpandedComments(prev => {
      const next = new Set(prev);
      if (next.has(postId)) {
        next.delete(postId);
      } else {
        next.add(postId);
      }
      return next;
    });
  };

  const handleLike = (postId: string, isLiked: boolean) => {
    likePost.mutate({ postId, isLiked });
    onLike?.(postId);
  };

  return (
    <div className="space-y-4">
      {/* Back Button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={onBack}
        className="gap-2 -ml-2"
      >
        <ArrowLeft className="w-4 h-4" />
        {t('thread.back')}
      </Button>

      {/* Challenge Header Card */}
      <div
        id={challengePost?.id ? `post-${challengePost.id}` : undefined}
        className="scroll-mt-24"
      >
        <DoneCard
          hover={false}
          className={
            focusPostId && challengePost?.id === focusPostId
              ? 'ring-2 ring-primary/30'
              : undefined
          }
        >
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <ClickableAvatar
                userId={creatorId}
                src={creatorAvatar}
                alt={creatorName}
                size="lg"
              />
              <div>
                <ClickableUsername
                  userId={creatorId}
                  fullName={creatorName}
                  username={creatorUsername}
                />
                {createdAt && (
                  <p className="text-xs text-muted-foreground">
                    {t('thread.created')} {formatDistanceToNow(new Date(createdAt), { addSuffix: true, locale: dateLocale })}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <CategoryBadge category={challenge.category as ChallengeCategory} />
              <StatusBadge status={challenge.status as ChallengeStatus} />
            </div>
          </div>

          <h2 className="font-bold text-xl mb-3">{challenge.title}</h2>
          <p className="text-muted-foreground mb-4">{challenge.description}</p>

          {/* Challenge Stats */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3 sm:gap-4 mb-4 text-sm text-muted-foreground">
             <div className="flex items-center gap-1.5">
               <Calendar className="w-4 h-4 flex-shrink-0" />
               <span>{t('thread.days', { count: durationDays })}</span>
             </div>
             <div className="flex items-center gap-1.5">
               <Trophy className="w-4 h-4 flex-shrink-0" />
               <span>{t('thread.karma', { count: karmaReward })}</span>
             </div>
             <div className="flex items-center gap-1.5">
               <Users className="w-4 h-4 flex-shrink-0" />
               <span>{t('thread.participants', { count: startCount })}</span>
             </div>
          </div>

          {/* Proof Note */}
          {proofNote && (
            <div className="bg-secondary/50 rounded-lg p-3 mb-4">
              <p className="text-xs font-medium text-muted-foreground mb-1">{t('thread.proofRequired')}</p>
              <p className="text-sm">{proofNote}</p>
            </div>
          )}

          {/* Voting Section for challenges - placed after description and proof note */}
          {(() => {
            if (threadOwner) return null;

            if (votingEnded) {
              return (
                <div className={`border rounded-lg p-4 mb-4 ${
                  wasRejectedByVoting 
                    ? 'bg-destructive/5 border-destructive/20' 
                    : 'bg-muted/30 border-border'
                }`}>
                  <div className="flex items-center gap-2 mb-3">
                    <Vote className={`w-5 h-5 ${wasRejectedByVoting ? 'text-destructive' : 'text-muted-foreground'}`} />
                    <span className="font-semibold text-sm">
                       {wasRejectedByVoting ? t('thread.challengeDeclined') : t('thread.votingResults')}
                    </span>
                  </div>
                  <VoteButtons votesUp={challengeVotesUp} votesDown={challengeVotesDown} showResultsOnly />
                </div>
              );
            }

            if (!isPending) return null;

            return (
              <div className="bg-warning/5 border border-warning/20 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-2 mb-3">
                  <Vote className="w-5 h-5 text-warning" />
                  <span className="font-semibold text-sm">{t('thread.communityVote')}</span>
                  {challenge.voting_ends_at && (
                    <span className="text-xs text-muted-foreground ml-auto flex items-center gap-1">
                       <Clock className="w-3 h-3" />
                       {t('thread.votingEnds')} {formatDistanceToNow(new Date(challenge.voting_ends_at), { addSuffix: true, locale: dateLocale })}
                    </span>
                  )}
                </div>
                 <p className="text-sm text-muted-foreground mb-3">
                   {t('thread.votePrompt')}
                </p>
                <VoteButtons
                  votesUp={challengeVotesUp}
                  votesDown={challengeVotesDown}
                  myVote={challengePostMyVote}
                  onVote={(verdict) => challengePost && onVote?.(challengePost.id, verdict)}
                  prominent
                />
              </div>
            );
          })()}

          {/* Deadline - Only show for commitment threads with a valid ends_at, no final proof submitted, and deadline not yet passed */}
          {threadOwner && threadEndsAt && 
           !posts.some(p => (p.post_type ?? p.postType) === 'final_proof') &&
           new Date(threadEndsAt).getTime() > Date.now() && (
            <div className="flex flex-col items-center gap-2 mb-4">
              <p className="text-sm text-muted-foreground">
                {t('thread.submitProofBy')} <span className="font-medium text-foreground">{format(new Date(threadEndsAt), 'MMMM d, yyyy \'at\' h:mm a', { locale: dateLocale })}</span>
              </p>
              <DeadlineIndicator deadline={threadEndsAt} />
            </div>
          )}

          {/* COMMIT button - only show for commitable challenges */}
          {isCommitable && profile && !hasActiveCommitment && (
            <Button
              onClick={() => setShowCommitModal(true)}
              className="w-full rounded-button mb-4"
              disabled={joinChallenge.isPending}
            >
              {t('thread.commitToChallenge')}
            </Button>
          )}
          {isCommitable && profile && hasActiveCommitment && (
            <div className="text-center text-sm text-muted-foreground mb-4 py-2 bg-secondary rounded-button">
              {t('thread.alreadyCommitted')}
            </div>
          )}

          {/* Show rejection notice for challenges rejected by voting */}
          {wasRejectedByVoting && (
            <div className="text-center text-sm text-destructive mb-4 py-3 px-4 bg-destructive/10 border border-destructive/20 rounded-button">
              {t('thread.challengeNotApproved')}
            </div>
          )}

          {/* Challenge Post Actions (likes/comments) */}
          {challengePost && (
            <>
              <div className="flex items-center gap-4 pt-3 border-t border-border">
                <LikeButton
                  likesCount={challengePost.likes_count ?? challengePost.likesCount ?? 0}
                  isLiked={challengePost.isLiked}
                  onLike={() => handleLike(challengePost.id, challengePost.isLiked ?? false)}
                />
                <CommentButton
                  commentsCount={challengePost.comments_count ?? challengePost.commentsCount ?? 0}
                  onClick={() => toggleComments(challengePost.id)}
                />
              </div>

              {/* Comments Section for main challenge post */}
              {expandedComments.has(challengePost.id) && <PostComments postId={challengePost.id} />}
            </>
          )}
        </DoneCard>
      </div>

      {/* Commitment Note (if viewing own progress) */}
      {commitmentNote && (
        <DoneCard hover={false} className="border-l-4 border-l-primary">
          <p className="text-xs font-medium text-muted-foreground mb-1">{t('thread.myCommitment')}</p>
          <p className="text-sm">{commitmentNote}</p>
        </DoneCard>
      )}

      {/* Timeline Divider */}
      {sortedPosts.length > 0 && (
        <div className="flex items-center gap-4 py-2">
          <div className="flex-1 border-t border-border" />
          <span className="text-xs text-muted-foreground font-medium">
            {sortedPosts.length !== 1 
              ? t('thread.updatesCountPlural', { count: sortedPosts.length, username: threadAuthorUsername })
              : t('thread.updatesCount', { count: sortedPosts.length, username: threadAuthorUsername })}
          </span>
          <div className="flex-1 border-t border-border" />
        </div>
      )}

      {/* Posts Timeline */}
      <div className="space-y-4">
        {sortedPosts.map((post, index) => {
          const postType = post.post_type ?? post.postType;
          const userId = post.user_id ?? post.userId ?? '';
          const userName = post.user?.full_name ?? post.user?.fullName ?? threadAuthorName;
          const userUsername = post.user?.username ?? threadAuthorUsername;
          const userAvatar = post.user?.avatar_url ?? post.user?.avatarUrl ?? threadAuthorAvatar;
          const mediaUrl = post.media_url ?? post.mediaUrl;
          const mediaType = post.media_type ?? post.mediaType;
          // Derive imageUrl from mediaUrl when mediaType is 'image'
          const imageUrl = post.image_url ?? post.imageUrl ?? (mediaType === 'image' ? mediaUrl : undefined);
          const likesCount = post.likes_count ?? post.likesCount ?? 0;
          const commentsCount = post.comments_count ?? post.commentsCount ?? 0;
          const postCreatedAt = post.created_at ?? post.createdAt;
          const isProof = postType === 'final_proof';
          const isPendingReview = post.post_status === 'pending_review';
          const isApproved = post.post_status === 'approved';
          const isRejected = post.post_status === 'rejected';
          const postVotesUp = post.votes_up ?? 0;
          const postVotesDown = post.votes_down ?? 0;
          const votingEnded = post.voting_deadline && new Date(post.voting_deadline) < new Date();

          // Check if this is a system/commitment post
          const isCommitmentPost =
            post.content?.startsWith('COMMITMENT:') ||
            post.content?.includes('I just committed to') || 
            post.content?.includes('Wish me luck') ||
            post.content?.includes('System: New Challenger');
          const isSystemMessage = (() => {
            const c = (post.content ?? '').toLowerCase();
            if (!c) return false;

            return (
              c.includes('voting result') ||
              c.includes('voting results') ||
              c.includes('challenge approved') ||
              c.includes('challenge rejected') ||
              c.includes('challenge is valid') ||
              c.includes('challenge is invalid') ||
              c.includes('challenge valid') ||
              c.includes('challenge completed') ||
              c.includes('challenge failed') ||
              c.includes('successfully completed') ||
              c.includes('did not submit') ||
              c.includes('proof approved') ||
              c.includes('proof rejected') ||
              c.includes('proof is valid') ||
              c.includes('proof is invalid') ||
              c.includes('has been approved') ||
              c.includes('has been rejected') ||
              (c.includes('final proof') && (c.includes('approved') || c.includes('rejected'))) ||
              (c.includes('system') && (c.includes('approved') || c.includes('rejected') || c.includes('valid') || c.includes('invalid') || c.includes('completed') || c.includes('failed')))
            );
          })();

          return (
            <div
              key={post.id}
              id={`post-${post.id}`}
              className={`relative scroll-mt-24 ${focusPostId === post.id ? 'ring-2 ring-primary/30 rounded-card' : ''}`}
            >
              <DoneCard hover={false} className={isProof ? 'border-2 border-success/30' : ''}>
                {/* Post Header */}
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <ClickableAvatar userId={userId} src={userAvatar} alt={userName} size="md" />
                    <div>
                      <ClickableUsername userId={userId} fullName={userName} username={userUsername} />
                      {postCreatedAt && (
                        <p className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(postCreatedAt), { addSuffix: true, locale: dateLocale })}
                        </p>
                      )}
                    </div>
                  </div>

                  {isProof && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground whitespace-nowrap w-fit">
                      {t('thread.finalProof')}
                    </span>
                  )}

                  {!isProof && isApproved && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground whitespace-nowrap w-fit">
                      ✅ {t('thread.system')}
                    </span>
                  )}

                  {!isProof && isRejected && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground whitespace-nowrap w-fit">
                      ❌ {t('thread.system')}
                    </span>
                  )}

                  {!isProof && !isApproved && !isRejected && !isCommitmentPost && isSystemMessage && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground whitespace-nowrap w-fit">
                      🛡️ {t('thread.system')}
                    </span>
                  )}

                  {!isProof && isCommitmentPost && !isApproved && !isRejected && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground whitespace-nowrap w-fit">
                      {t('thread.committed')}
                    </span>
                  )}

                  {postType === 'update' && !isCommitmentPost && !isSystemMessage && !isApproved && !isRejected && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground whitespace-nowrap w-fit">
                      {t('thread.updateNumber', { number: index + 1 })}
                    </span>
                  )}
                </div>

                {/* Challenge Info Section - Same as Feed view */}
                <div className="bg-secondary/50 rounded-lg p-3 mb-4 border border-border">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Target className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-semibold text-sm truncate">{challenge.title}</span>
                        <CategoryBadge category={challenge.category as ChallengeCategory} />
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {t('thread.days', { count: durationDays })}
                        </span>
                        <span className="flex items-center gap-1">
                          <Trophy className="w-3 h-3" />
                          {t('thread.karma', { count: karmaReward })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Voting Section for pending proof */}
                {isProof && isPendingReview && !votingEnded && (
                  <div className="bg-warning/5 border border-warning/20 rounded-lg p-4 mb-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Vote className="w-5 h-5 text-warning" />
                      <span className="font-semibold text-sm">{t('thread.verifyProof')}</span>
                      {post.voting_deadline && (
                        <span className="text-xs text-muted-foreground ml-auto flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {t('thread.votingEnds')} {formatDistanceToNow(new Date(post.voting_deadline), { addSuffix: true, locale: dateLocale })}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      {t('thread.verifyPrompt')}
                    </p>
                    <VoteButtons
                      votesUp={postVotesUp}
                      votesDown={postVotesDown}
                      myVote={post.myVote ?? null}
                      onVote={(verdict) => onVote?.(post.id, verdict)}
                      prominent
                    />
                  </div>
                )}

                {/* Voting Results - Show for ended voting (always show counts, even 0/0) */}
                {isProof && votingEnded && (
                  <div className="bg-muted/30 border border-border rounded-lg p-4 mb-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Vote className="w-5 h-5 text-muted-foreground" />
                      <span className="font-semibold text-sm">{t('thread.votingResults')}</span>
                    </div>
                    <VoteButtons votesUp={postVotesUp} votesDown={postVotesDown} showResultsOnly />
                  </div>
                )}

                {/* Content */}
                {post.content && (() => {
                  // Determine if this is a system notification (for styled rendering)
                  const isSystemNotification = isSystemMessage || isApproved || isRejected;
                  
                  // Handle system notifications (same styling as UpdateCard)
                  const parsedSystem = isSystemNotification ? parseSystemMessage(post.content, t) : null;
                  
                  if (parsedSystem) {
                    const isApprovedType = parsedSystem.type === 'approved';
                    const isRejectedType = parsedSystem.type === 'rejected';
                    
                    return (
                      <div className={`relative overflow-hidden rounded-xl mb-4 border ${
                        isApprovedType 
                          ? 'border-green-500/20 bg-green-500/5' 
                          : isRejectedType 
                            ? 'border-destructive/20 bg-destructive/5'
                            : 'border-border bg-muted/30'
                      }`}>
                        <div className={`h-0.5 w-full ${
                          isApprovedType 
                            ? 'bg-gradient-to-r from-green-500/60 via-green-400/40 to-transparent' 
                            : isRejectedType 
                              ? 'bg-gradient-to-r from-destructive/60 via-destructive/40 to-transparent'
                              : 'bg-gradient-to-r from-muted-foreground/40 via-muted-foreground/20 to-transparent'
                        }`} />
                        <div className="px-4 py-3 flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            isApprovedType 
                              ? 'bg-green-500/15' 
                              : isRejectedType 
                                ? 'bg-destructive/15'
                                : 'bg-muted'
                          }`}>
                            {isApprovedType && <CheckCircle2 className="w-[18px] h-[18px] text-green-500" />}
                            {isRejectedType && <XCircle className="w-[18px] h-[18px] text-destructive" />}
                            {parsedSystem.type === 'info' && <Shield className="w-[18px] h-[18px] text-muted-foreground" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`font-medium text-sm leading-tight ${
                              isApprovedType 
                                ? 'text-green-600 dark:text-green-400' 
                                : isRejectedType 
                                  ? 'text-destructive'
                                  : 'text-foreground'
                            }`}>
                              {parsedSystem.title}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                              {parsedSystem.description}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  
                  // Render commitment posts as styled cards
                  if (isCommitmentPost) {
                    const parsed = parseCommitmentContent(post.content);
                    if (parsed) {
                      return (
                        <div className="rounded-lg p-4 mb-4 bg-primary/5 border-l-4 border-primary">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-primary/20">
                              <Target className="w-4 h-4 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-semibold text-sm text-primary">
                                {t('thread.challengeAccepted')}
                              </h4>
                              <p className="text-xs text-muted-foreground">
                                {t('thread.startedChallenge', { name: parsed.challengeName })}
                                {parsed.note && <span className="italic"> — "{parsed.note}"</span>}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    }
                  }
                  // Regular content
                  return <p className="text-sm mb-4 whitespace-pre-wrap">{post.content}</p>;
                })()}

                {/* Media */}
                {imageUrl && (
                  <div className="mb-4 rounded-lg overflow-hidden">
                    <img
                      src={imageUrl}
                      alt="Post media"
                      className="w-full h-auto max-h-96 object-cover"
                    />
                  </div>
                )}

                {mediaUrl && mediaType === 'video' && (() => {
                  const safeEmbedUrl = getSafeVideoEmbedUrl(mediaUrl);
                  return safeEmbedUrl ? (
                    <div className="mb-4 rounded-lg overflow-hidden aspect-video">
                      <iframe
                        src={safeEmbedUrl}
                        title="Video"
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : null;
                })()}

                {/* Actions */}
                <div className="flex items-center gap-4 pt-3 border-t border-border">
                  <LikeButton
                    likesCount={likesCount}
                    isLiked={post.isLiked}
                    onLike={() => handleLike(post.id, post.isLiked ?? false)}
                  />
                  <CommentButton
                    commentsCount={commentsCount}
                    onClick={() => toggleComments(post.id)}
                  />
                </div>

                {/* Comments Section */}
                {expandedComments.has(post.id) && (
                  <PostComments postId={post.id} />
                )}
              </DoneCard>
            </div>
          );
        })}
      </div>

      {sortedPosts.length === 0 && !threadOwner && (
        <DoneCard className="text-center py-8" hover={false}>
          <p className="text-muted-foreground">
            {t('thread.noUpdatesYet')}
          </p>
        </DoneCard>
      )}

      {/* Add Update / Post Final Proof CTA - Only for thread owner (commitment threads) */}
      {threadOwner && profile?.id === threadOwner.id && isActive && onAddUpdate && (() => {
        // IMPORTANT: Use the same deadline as the countdown above.
        // For commitment threads we show the countdown based on threadEndsAt,
        // so the CTA must use threadEndsAt too (fallback to challenge.deadline).
        const effectiveDeadline = threadEndsAt ?? challenge.deadline;
        if (!effectiveDeadline) return null;

        const deadlineDate = new Date(effectiveDeadline);
        const now = new Date();

        // Use milliseconds for accurate comparison (24 hours = 86400000 ms)
        const msUntilDeadline = deadlineDate.getTime() - now.getTime();
        const hoursUntilDeadline = msUntilDeadline / (1000 * 60 * 60);

        // If deadline has passed, don't show any posting options - challenge is failed
        if (hoursUntilDeadline <= 0) {
          return (
            <div className="mt-6 text-center py-4 px-4 bg-destructive/10 border border-destructive/20 rounded-button">
              <p className="text-sm text-destructive font-medium">
                {t('thread.deadlinePassed')}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {t('thread.deadlinePassedDesc')}
              </p>
            </div>
          );
        }

        // Final window is strictly less than 24 hours (not <= 24)
        const isInFinalWindow = hoursUntilDeadline < 24 && hoursUntilDeadline > 0;
        const hasFinalProof = sortedPosts.some(p => (p.post_type ?? p.postType) === 'final_proof');
        
        // Don't show if already submitted final proof
        if (hasFinalProof) return null;
        
        return (
          <div className="mt-6">
            <Button
              onClick={() => onAddUpdate(isInFinalWindow ? 'final_proof' : 'update')}
              className="w-full rounded-button gap-2"
              variant="outline"
            >
              {isInFinalWindow ? (
                <>
                  <Send className="w-4 h-4" />
                  {t('thread.postFinalProof')}
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  {t('thread.postUpdate')}
                </>
              )}
            </Button>
            <p className="text-xs text-center text-muted-foreground mt-2">
              {isInFinalWindow 
                ? t('thread.finalWindowHint')
                : t('thread.updateHint')
              }
            </p>
          </div>
        );
      })()}

      {/* Commit Confirmation Modal */}
      <CommitConfirmationModal
        open={showCommitModal}
        onOpenChange={setShowCommitModal}
        challenge={{
          id: challenge.id,
          title: challenge.title,
          description: challenge.description,
          durationDays,
          karmaReward,
          proofNote,
          deadline: new Date(challenge.deadline),
          startCount,
        }}
        onConfirm={handleConfirmCommit}
      />
    </div>
  );
}
