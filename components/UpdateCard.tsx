import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DoneCard } from '@/components/ui/DoneCard';
import { ClickableAvatar } from '@/components/ClickableAvatar';
import { ClickableUsername } from '@/components/ClickableUsername';
import { LikeButton } from '@/components/LikeButton';
import { CommentButton } from '@/components/CommentButton';
import { VoteButtons } from '@/components/VoteButtons';
import { Post } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { uk, enUS } from 'date-fns/locale';
import { Layers, Vote, Clock, Calendar, Trophy, Target, CheckCircle2, XCircle, Shield } from 'lucide-react';
import { getSafeVideoEmbedUrl } from '@/lib/videoValidation';
import { Button } from '@/components/ui/button';
import { CategoryBadge } from '@/components/CategoryBadge';
import { useAuthPrompt } from '@/contexts/AuthPromptContext';
import { ChallengeInfoModal } from '@/components/ChallengeInfoModal';

// Parse system message to extract meaningful content
function parseSystemMessage(content: string): { type: 'approved' | 'rejected' | 'info'; title: string; description: string } | null {
  if (!content) return null;
  
  const lower = content.toLowerCase();
  
  // Helper to extract challenge name from quotes (supports regular and smart quotes)
  const extractChallengeName = (text: string): string => {
    const match = text.match(/["""]([^"""]+)["""]/);
    return match ? match[1] : 'the challenge';
  };
  
  // IMPORTANT: Check for rejected/invalid BEFORE approved/valid
  // because "invalid" contains "valid" as a substring
  
  // Challenge rejected patterns (check FIRST)
  if (lower.includes('challenge') && (lower.includes('invalid') || lower.includes('rejected') || lower.includes('not valid'))) {
    return {
      type: 'rejected',
      title: 'Challenge Declined',
      description: `The community declined "${extractChallengeName(content)}" — it didn't meet the requirements or wasn't considered logical.`
    };
  }
  
  // Challenge approved patterns (check AFTER rejected)
  if (lower.includes('challenge') && (lower.includes('valid') || lower.includes('approved')) && !lower.includes('completed')) {
    return {
      type: 'approved',
      title: 'Challenge Approved ✓',
      description: `The community approved "${extractChallengeName(content)}". It's now open for commitments!`
    };
  }
  
  // Challenge Failed - deadline missed (check before proof patterns)
  if (lower.includes('challenge failed') || (lower.includes('did not submit') && lower.includes('deadline'))) {
    return {
      type: 'rejected',
      title: 'Challenge Failed',
      description: `The deadline for "${extractChallengeName(content)}" has passed without a final proof. Challenge marked as failed.`
    };
  }

  // Challenge Completed - proof verified by community
  if (lower.includes('challenge completed') || lower.includes('successfully completed') || 
      (lower.includes('proof') && lower.includes('verified'))) {
    const karmaMatch = content.match(/\+(\d+)\s*karma/i);
    const karma = karmaMatch ? karmaMatch[1] : '';
    return {
      type: 'approved',
      title: 'Challenge Completed!',
      description: `The community verified the proof for "${extractChallengeName(content)}". Challenge successfully completed${karma ? ` — +${karma} karma earned!` : '!'}`
    };
  }

  // Proof rejected patterns (check FIRST)
  if (lower.includes('proof') && (lower.includes('invalid') || lower.includes('rejected') || lower.includes('not valid'))) {
    return {
      type: 'rejected',
      title: 'Challenge Failed',
      description: 'The community decided that the proof was not sufficient. Challenge not completed.'
    };
  }
  
  // Proof approved patterns (check AFTER rejected)
  if (lower.includes('proof') && (lower.includes('valid') || lower.includes('approved'))) {
    return {
      type: 'approved',
      title: 'Challenge Completed!',
      description: 'The community verified the proof. Challenge successfully completed — karma awarded!'
    };
  }
  
  // Generic voting result
  if (lower.includes('voting result')) {
    return {
      type: 'info',
      title: 'Voting Complete',
      description: 'The community voting period has ended.'
    };
  }
  
  return null;
}

// Parse commitment message to extract challenge name and note
function parseCommitmentMessage(content: string): { challengeName: string; note: string | null } | null {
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

interface UpdateCardProps {
  post: Post;
  onLike?: () => void;
  onComment?: () => void;
  onVote?: (verdict: boolean) => void;
  onChallengeClick?: () => void;
  onViewThread?: () => void;
  onCommit?: () => void; // Handler for commit CTA in challenge info section
  relatedPostsCount?: number;
  showChallengeInfo?: boolean; // Show challenge info section (for Feed view, not Thread view)
  updateNumber?: number; // For showing "Update #1", "Update #2" etc.
  hasActiveCommitment?: boolean; // Whether user already committed to this challenge
}

export function UpdateCard({ 
  post, 
  onLike, 
  onComment, 
  onVote,
  onChallengeClick,
  onViewThread,
  onCommit,
  relatedPostsCount = 0,
  showChallengeInfo = false,
  updateNumber,
  hasActiveCommitment = false,
}: UpdateCardProps) {
  const { t, i18n } = useTranslation();
  const { requireAuth } = useAuthPrompt();
  const [showChallengeModal, setShowChallengeModal] = useState(false);
  const dateLocale = i18n.language === 'uk' ? uk : enUS;
  const isProof = post.postType === 'final_proof';
  const isPendingReview = post.postStatus === 'pending_review';
  const isApproved = post.postStatus === 'approved';
  const isRejected = post.postStatus === 'rejected';

  // System-ish messages that are stored as "update" posts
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
      c.includes('challenge completed') ||
      c.includes('challenge failed') ||
      c.includes('proof approved') ||
      c.includes('proof rejected') ||
      c.includes('proof is valid') ||
      c.includes('proof is invalid') ||
      c.includes('has been approved') ||
      c.includes('has been rejected') ||
      c.includes('successfully completed') ||
      c.includes('did not submit') ||
      (c.includes('system') && (c.includes('approved') || c.includes('rejected') || c.includes('valid') || c.includes('invalid') || c.includes('completed') || c.includes('failed')))
    );
  })();

  // Check if voting has ended (for both challenge and proof voting)
  const votingEnded = !!post.votingDeadline && new Date(post.votingDeadline) < new Date();

  // Determine if this is any type of system notification (for card styling)
  const isSystemNotification = isSystemMessage || isApproved || isRejected;

  return (
    <>
    <DoneCard className="animate-fade-in">
      {/* Header - Mobile optimized */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <ClickableAvatar
            userId={post.userId}
            src={post.user.avatarUrl}
            alt={post.user.fullName}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <ClickableUsername
              userId={post.userId}
              fullName={post.user.fullName}
              username={post.user.username}
            />
            <p className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true, locale: dateLocale })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {isProof && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground whitespace-nowrap w-fit">
              🏆 {t('updateCard.finalProof')}
            </span>
          )}

          {/* Explicit system status */}
          {!isProof && isApproved && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground whitespace-nowrap w-fit">
              ✅ System
            </span>
          )}
          {!isProof && isRejected && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground whitespace-nowrap w-fit">
              ❌ System
            </span>
          )}

          {/* System messages that were previously labeled as Update */}
          {!isProof && !isApproved && !isRejected && !isCommitmentPost && isSystemMessage && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground whitespace-nowrap w-fit">
              🛡️ System
            </span>
          )}

          {!isProof && isCommitmentPost && !isApproved && !isRejected && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground whitespace-nowrap w-fit">
              🚀 Committed
            </span>
          )}

          {!isProof && !isCommitmentPost && !isApproved && !isRejected && !isSystemMessage && updateNumber !== undefined && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground whitespace-nowrap w-fit">
              Update #{updateNumber}
            </span>
          )}

          {/* Default tag for Feed view when no updateNumber is provided */}
          {!isProof && !isCommitmentPost && !isApproved && !isRejected && !isSystemMessage && updateNumber === undefined && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground whitespace-nowrap w-fit">
              📝 Update
            </span>
          )}
        </div>
      </div>

      {/* Challenge Info Section - Only shown in Feed view */}
      {showChallengeInfo && post.challenge && (
        <div 
          className="bg-secondary/50 rounded-lg p-3 mb-4 border border-border cursor-pointer hover:bg-secondary/70 transition-colors"
          onClick={() => setShowChallengeModal(true)}
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Target className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="font-semibold text-sm truncate">{post.challenge.title}</span>
                {/* Category badge inline with title on desktop only */}
                <span className="hidden sm:inline-flex">
                  <CategoryBadge category={post.challenge.category} />
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                {/* Category badge first on mobile only */}
                <span className="sm:hidden">
                  <CategoryBadge category={post.challenge.category} />
                </span>
                <span className="flex items-center gap-1 whitespace-nowrap">
                  <Calendar className="w-3 h-3" />
                  {t('challengeCard.daysCount', { count: post.challenge.durationDays })}
                </span>
                <span className="flex items-center gap-1 whitespace-nowrap">
                  <Trophy className="w-3 h-3" />
                  {post.challenge.karmaReward} {t('challengeCard.karma')}
                </span>
              </div>
            </div>
            {/* Commit CTA - hidden on mobile, shown on desktop */}
            <div className="hidden sm:flex items-center flex-shrink-0">
              {hasActiveCommitment ? (
                <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-button w-fit">
                  ✓ {t('challengeCard.committed')}
                </span>
              ) : onCommit && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!requireAuth('join this challenge')) return;
                    onCommit();
                  }}
                  className="text-xs text-primary hover:text-primary hover:bg-primary/10 w-fit"
                >
                  {t('challengeCard.commitToChallenge')}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Voting Section - Distinct background for pending proof */}
      {isProof && isPendingReview && !votingEnded && (
        <div className="bg-muted/40 rounded-lg p-4 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Vote className="w-5 h-5 text-primary" />
            <span className="font-semibold text-sm">{t('updateCard.verifyProof')}</span>
            {post.votingDeadline && (
              <span className="text-xs text-muted-foreground ml-auto flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {t('challengeCard.votingEnds')} {formatDistanceToNow(new Date(post.votingDeadline), { addSuffix: true, locale: dateLocale })}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mb-3">{t('updateCard.verifyPrompt')}</p>
          <VoteButtons
            votesUp={post.votesUp}
            votesDown={post.votesDown}
            myVote={post.myVote}
            onVote={onVote}
            prominent
          />
        </div>
      )}

      {/* Voting Results - Distinct background for ended voting */}
      {isProof && votingEnded && (
        <div className="bg-muted/40 rounded-lg p-4 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Vote className="w-5 h-5 text-muted-foreground" />
            <span className="font-semibold text-sm">{t('challengeCard.votingResults')}</span>
          </div>
          <VoteButtons votesUp={post.votesUp} votesDown={post.votesDown} showResultsOnly />
        </div>
      )}

      {/* Challenge Reference - Only shown in Thread view when no challenge info section */}
      {post.challenge && !showChallengeInfo && !onViewThread && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
          <span className="font-medium truncate">{post.challenge.title}</span>
        </div>
      )}

      {/* Content - Special rendering for system messages and commitments */}
      {post.content && (() => {
        // Handle system notifications
        const parsedSystem = isSystemNotification ? parseSystemMessage(post.content) : null;
        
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
              {/* Subtle gradient accent bar at top */}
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
        
        // Handle commitment posts
        if (isCommitmentPost) {
          const parsed = parseCommitmentMessage(post.content);
          if (parsed) {
            return (
              <div className="relative overflow-hidden rounded-xl mb-4 border border-primary/20 bg-primary/5">
                <div className="h-0.5 w-full bg-gradient-to-r from-primary/60 via-primary/30 to-transparent" />
                <div className="px-4 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-primary/15">
                    <Target className="w-[18px] h-[18px] text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-primary leading-tight">
                      Challenge Accepted
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                      Started "{parsed.challengeName}"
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

      {/* Media - Image */}
      {(post.imageUrl || (post.mediaType === 'image' && post.mediaUrl)) && (
        <div className="mb-4 rounded-lg overflow-hidden">
          <img
            src={post.imageUrl || post.mediaUrl}
            alt="Post media"
            className="w-full h-auto max-h-96 object-cover"
          />
        </div>
      )}

      {post.mediaUrl && post.mediaType === 'video' && (() => {
        const safeEmbedUrl = getSafeVideoEmbedUrl(post.mediaUrl);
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
      <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-border">
        <LikeButton likesCount={post.likesCount} isLiked={post.isLiked} onLike={onLike} />
        <CommentButton commentsCount={post.commentsCount} onClick={onComment} />
        {onViewThread && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onViewThread}
            className="gap-2 text-muted-foreground hover:text-foreground ml-auto"
          >
            <Layers className="w-4 h-4" />
            <span>{t('challengeCard.seeThread')}</span>
          </Button>
        )}
      </div>
    </DoneCard>

    {/* Challenge Info Modal */}
    {showChallengeInfo && post.challenge && (
      <ChallengeInfoModal
        open={showChallengeModal}
        onOpenChange={setShowChallengeModal}
        challenge={post.challenge}
        hasActiveCommitment={hasActiveCommitment}
        onCommit={onCommit}
      />
    )}
    </>
  );
}
