import { useState, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Layout } from '@/components/layout/Layout';
import { useCreateModal } from '@/contexts/CreateModalContext';
import { DoneCard } from '@/components/ui/DoneCard';
import { Avatar } from '@/components/Avatar';
import { ThreadStatusBadge } from '@/components/ThreadStatusBadge';
import { DeadlineIndicator } from '@/components/DeadlineIndicator';
import { CategoryBadge } from '@/components/CategoryBadge';
import { ChallengeThread } from '@/components/ChallengeThread';
import { FollowersModal } from '@/components/FollowersModal';
import { CommitConfirmationModal } from '@/components/CommitConfirmationModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useAuthPrompt } from '@/contexts/AuthPromptContext';
import { 
  useProfile,
  useUserStats,
  useUserProgress,
  useUserChallenges,
  useFollowUser,
  useIsFollowing,
} from '@/hooks/useProfile';
import { useThreadData } from '@/hooks/useThreadData';
import { useJoinChallenge, useVoteOnPost } from '@/hooks/useFeed';
import { 
  Settings, 
  HelpCircle, 
  Trophy, 
  Target, 
  CheckCircle, 
  TrendingUp,
  Edit,
  Loader2,
  ChevronRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { uk, enUS } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { supabase } from '@/lib/supabaseClient';
import { toast } from 'sonner';
import { ChallengeCategory } from '@/types';

// Inner component to access useLayout within the Layout context
function ProfileThreadView({
  threadData,
  progress,
  viewingThread,
  setSearchParams,
  voteOnPost,
  showCommitModal,
  setShowCommitModal,
  selectedChallengeForCommit,
  handleConfirmCommit,
}: {
  threadData: any;
  progress: any;
  viewingThread: string;
  setSearchParams: (params: any) => void;
  voteOnPost: any;
  showCommitModal: boolean;
  setShowCommitModal: (open: boolean) => void;
  selectedChallengeForCommit: any;
  handleConfirmCommit: (note: string) => Promise<void>;
}) {
  const { openCreateModal } = useCreateModal();
  
  const commitmentNote = threadData.commitment_note || 
    progress?.find((p: any) => p.thread_id === viewingThread)?.commitment_note;

  const handleAddUpdate = (mode: 'update' | 'final_proof') => {
    const challengeId = threadData?.challenge?.id;
    openCreateModal(mode, challengeId);
  };

  return (
    <>
      <div className="container max-w-2xl mx-auto px-4">
        <ChallengeThread
          challenge={threadData.challenge}
          posts={threadData.posts}
          challengePost={threadData.challengePost}
          commitmentNote={commitmentNote || undefined}
          threadOwner={threadData.type === 'commitment' ? threadData.owner : null}
          threadEndsAt={threadData.ends_at}
          onBack={() => {
            setSearchParams({});
            window.scrollTo(0, 0);
          }}
          onComment={() => {}}
          onVote={(postId, verdict) => {
            const post = threadData.challengePost?.id === postId 
              ? threadData.challengePost 
              : threadData.posts.find((p: any) => p.id === postId);
            voteOnPost.mutate({
              postId,
              challengeId: threadData.challenge!.id,
              verdict,
              currentVote: post?.myVote ?? null,
            });
          }}
          onAddUpdate={handleAddUpdate}
        />
      </div>
      
      <CommitConfirmationModal
        open={showCommitModal}
        onOpenChange={setShowCommitModal}
        challenge={selectedChallengeForCommit}
        onConfirm={handleConfirmCommit}
      />
    </>
  );
}

const Profile = () => {
  const { t, i18n } = useTranslation();
  const { userId } = useParams();
  const { profile: authProfile, refreshProfile } = useAuth();
  const joinChallenge = useJoinChallenge();
  const voteOnPost = useVoteOnPost();
  const [searchParams, setSearchParams] = useSearchParams();

  // Determine if viewing own profile or another user
  const isOwnProfile = !userId || userId === authProfile?.id;
  const profileId = isOwnProfile ? authProfile?.id : userId;

  // Thread viewing is URL-driven so links/buttons remain clickable even when "already on" profile
  const viewingThread = searchParams.get('thread');

  // Fetch profile data
  const { data: viewedProfile, isLoading: profileLoading } = useProfile(isOwnProfile ? null : profileId || null);
  const { data: stats, isLoading: statsLoading } = useUserStats(profileId || null);
  const { data: progress } = useUserProgress(profileId || null);
  const { data: userChallenges } = useUserChallenges(profileId || null);
  const { data: isFollowing } = useIsFollowing(isOwnProfile ? null : profileId || null);
  const followUser = useFollowUser();

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [followersModalOpen, setFollowersModalOpen] = useState(false);
  const [followersModalTab, setFollowersModalTab] = useState<'followers' | 'following'>('followers');
  const [showCommitModal, setShowCommitModal] = useState(false);
  const [selectedChallengeForCommit, setSelectedChallengeForCommit] = useState<any>(null);
  
  // Edit form state
  const [editFullName, setEditFullName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editBio, setEditBio] = useState('');

  // Fetch thread data when viewing (now by thread_id instead of challenge_id)
  const { data: threadData, isLoading: threadLoading } = useThreadData(viewingThread);

  // Use authProfile for own profile, viewedProfile for others
  const displayProfile = isOwnProfile ? authProfile : viewedProfile;

  const { requireAuth } = useAuthPrompt();

  const handleFollow = async () => {
    if (!requireAuth('follow this user')) return;
    if (!profileId) return;
    
    try {
      await followUser.mutateAsync({ 
        targetProfileId: profileId, 
        isFollowing: isFollowing || false 
      });
      toast.success(isFollowing ? t('toast.success.unfollowed') : t('toast.success.followed'));
    } catch (error) {
      toast.error(t('toast.error.followFailed'));
    }
  };

  const openEditModal = () => {
    if (authProfile) {
      setEditFullName(authProfile.full_name);
      setEditUsername(authProfile.username);
      setEditBio(authProfile.bio || '');
    }
    setIsEditModalOpen(true);
  };

  const openFollowersModal = (tab: 'followers' | 'following') => {
    if (!requireAuth('view the list of followers and following')) return;
    setFollowersModalTab(tab);
    setFollowersModalOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!authProfile) return;
    
    if (!editFullName.trim() || !editUsername.trim()) {
      toast.error(t('editProfileModal.error.required'));
      return;
    }

    if (editUsername.length < 3) {
      toast.error(t('editProfileModal.error.usernameLength'));
      return;
    }

    const usernameChanged = editUsername.trim().toLowerCase() !== authProfile.username;

    // Check 30-day cooldown for username changes
    if (usernameChanged && (authProfile as any).username_changed_at) {
      const lastChanged = new Date((authProfile as any).username_changed_at);
      const daysSince = Math.floor((Date.now() - lastChanged.getTime()) / (1000 * 60 * 60 * 24));
      if (daysSince < 30) {
        const daysLeft = 30 - daysSince;
        toast.error(t('editProfileModal.error.usernameCooldown', { days: daysLeft }));
        return;
      }
    }

    setIsSubmitting(true);
    
    try {
      const updateData: Record<string, any> = {
        full_name: editFullName.trim(),
        username: editUsername.trim().toLowerCase(),
        bio: editBio.trim() || null,
      };

      // Track username change timestamp
      if (usernameChanged) {
        updateData.username_changed_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', authProfile.id);

      if (error) {
        if (error.message.includes('duplicate') || error.code === '23505') {
          toast.error(t('editProfileModal.error.usernameTaken'));
        } else {
          toast.error(t('editProfileModal.error.updateFailed'));
        }
        return;
      }

      await refreshProfile();
      toast.success(t('editProfileModal.success'));
      setIsEditModalOpen(false);
    } catch (error) {
      toast.error(t('toast.error.generic'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Now accepts thread_id instead of challenge_id
  // Also scrolls to top when opening thread for consistency
  const handleThreadClick = (threadId: string | null) => {
    if (threadId) {
      setSearchParams({ thread: threadId });
      // Scroll to top when opening thread
      window.scrollTo(0, 0);
    } else {
      toast.error(t('toast.error.threadNotFound'));
    }
  };

  const handleCommit = () => {
    if (threadData?.challenge) {
      setSelectedChallengeForCommit({
        id: threadData.challenge.id,
        title: threadData.challenge.title,
        description: threadData.challenge.description,
        durationDays: threadData.challenge.duration_days,
        karmaReward: threadData.challenge.karma_reward,
        proofNote: threadData.challenge.proof_note || '',
      });
      setShowCommitModal(true);
    }
  };

  const handleConfirmCommit = async (commitmentNote: string) => {
    if (!selectedChallengeForCommit) return;
    
    try {
      await joinChallenge.mutateAsync({
        challengeId: selectedChallengeForCommit.id,
        commitmentNote,
      });
      toast.success(t('toast.success.committed'));
      setShowCommitModal(false);
    } catch (error: any) {
      toast.error(error.message || t('toast.error.commitFailed'));
    }
  };

  // Loading state
  if ((isOwnProfile && !authProfile) || (!isOwnProfile && profileLoading)) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </Layout>
    );
  }

  // Not found
  if (!displayProfile) {
    return (
      <Layout>
        <div className="container max-w-2xl mx-auto px-4">
          <DoneCard hover={false}>
            <p className="text-center text-muted-foreground py-8">
              {t('profile.userNotFound')}
            </p>
          </DoneCard>
        </div>
      </Layout>
    );
  }

  // Loading state for thread
  if (viewingThread && threadLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </Layout>
    );
  }

  // If viewing a thread
  if (viewingThread && threadData && threadData.challenge) {
    return (
      <Layout>
        <ProfileThreadView
          threadData={threadData}
          progress={progress}
          viewingThread={viewingThread}
          setSearchParams={setSearchParams}
          voteOnPost={voteOnPost}
          showCommitModal={showCommitModal}
          setShowCommitModal={setShowCommitModal}
          selectedChallengeForCommit={selectedChallengeForCommit}
          handleConfirmCommit={handleConfirmCommit}
        />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container max-w-2xl mx-auto px-4">
        {/* Profile Header */}
        <DoneCard className="mb-6" hover={false}>
          {/* Mobile layout */}
          <div className="sm:hidden">
            {/* Row 1: Avatar + Name + Action buttons */}
            <div className="flex items-center gap-3 mb-3">
              <Avatar src={displayProfile.avatar_url || undefined} alt={displayProfile.full_name} size="xl" className="w-14 h-14 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <h1 className="text-lg font-bold truncate">{displayProfile.full_name}</h1>
                <p className="text-muted-foreground text-xs">@{displayProfile.username}</p>
              </div>
              <div className="flex gap-1.5 flex-shrink-0">
                {isOwnProfile && (
                  <Button 
                    variant="outline" 
                    size="icon"
                    className="rounded-button h-8 w-8"
                    onClick={openEditModal}
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </Button>
                )}
                {!isOwnProfile && (
                  <Button 
                    size="sm" 
                    className="rounded-button"
                    variant={isFollowing ? 'outline' : 'default'}
                    onClick={handleFollow}
                    disabled={followUser.isPending}
                  >
                    {followUser.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isFollowing ? (
                      t('common.unfollow')
                    ) : (
                      t('common.follow')
                    )}
                  </Button>
                )}
                {isOwnProfile && (
                  <Button variant="outline" size="icon" asChild className="rounded-button h-8 w-8">
                    <Link to="/faq">
                      <HelpCircle className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                )}
                {isOwnProfile && (
                  <Button variant="outline" size="icon" asChild className="rounded-button h-8 w-8">
                    <Link to="/settings">
                      <Settings className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                )}
              </div>
            </div>
            {/* Bio */}
            {displayProfile.bio && <p className="text-sm text-muted-foreground mb-3">{displayProfile.bio}</p>}
            {/* Stats row */}
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-warning" />
                <span className="font-semibold">{displayProfile.karma}</span>
                <span className="text-muted-foreground text-xs">{t('profile.karma')}</span>
              </div>
              <button onClick={() => openFollowersModal('followers')} className="flex items-center gap-1 hover:underline">
                <span className="font-semibold">{stats?.followersCount ?? 0}</span>
                <span className="text-muted-foreground text-xs">{t('profile.followers')}</span>
              </button>
              <button onClick={() => openFollowersModal('following')} className="flex items-center gap-1 hover:underline">
                <span className="font-semibold">{stats?.followingCount ?? 0}</span>
                <span className="text-muted-foreground text-xs">{t('profile.following')}</span>
              </button>
            </div>
          </div>

          {/* Desktop/Tablet layout */}
          <div className="hidden sm:flex flex-row items-start gap-4">
            <Avatar src={displayProfile.avatar_url || undefined} alt={displayProfile.full_name} size="xl" className="w-20 h-20" />
            <div className="flex-1 text-left">
              <h1 className="text-xl font-bold">{displayProfile.full_name}</h1>
              <p className="text-muted-foreground text-sm mb-2">@{displayProfile.username}</p>
              {displayProfile.bio && <p className="text-sm mb-3">{displayProfile.bio}</p>}
              <div className="flex flex-wrap items-center justify-start gap-4 text-sm">
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <Trophy className="w-4 h-4 text-warning" />
                  <span className="font-semibold">{displayProfile.karma}</span>
                  <span className="text-muted-foreground">{t('profile.karma')}</span>
                </div>
                <button 
                  onClick={() => openFollowersModal('followers')}
                  className="flex items-center gap-1 hover:underline whitespace-nowrap"
                >
                  <span className="font-semibold">{stats?.followersCount ?? 0}</span>
                  <span className="text-muted-foreground">{t('profile.followers')}</span>
                </button>
                <button 
                  onClick={() => openFollowersModal('following')}
                  className="flex items-center gap-1 hover:underline whitespace-nowrap"
                >
                  <span className="font-semibold">{stats?.followingCount ?? 0}</span>
                  <span className="text-muted-foreground">{t('profile.following')}</span>
                </button>
              </div>
            </div>
            <div className="flex gap-2">
              {isOwnProfile && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="rounded-button gap-2 flex-shrink-0"
                  onClick={openEditModal}
                >
                  <Edit className="w-4 h-4" />
                  <span className="text-sm whitespace-nowrap">{t('profile.editProfile')}</span>
                </Button>
              )}
              {!isOwnProfile && (
                <Button 
                  size="sm" 
                  className="rounded-button"
                  variant={isFollowing ? 'outline' : 'default'}
                  onClick={handleFollow}
                  disabled={followUser.isPending}
                >
                  {followUser.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isFollowing ? (
                    t('common.unfollow')
                  ) : (
                    t('common.follow')
                  )}
                </Button>
              )}
              {isOwnProfile && (
                <Button variant="outline" size="icon" asChild className="rounded-button">
                  <Link to="/faq">
                    <HelpCircle className="w-4 h-4" />
                  </Link>
                </Button>
              )}
              {isOwnProfile && (
                <Button variant="outline" size="icon" asChild className="rounded-button">
                  <Link to="/settings">
                    <Settings className="w-4 h-4" />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </DoneCard>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <DoneCard className="text-center" hover={false}>
            <Target className="w-6 h-6 mx-auto mb-2 text-primary" />
            <p className="text-2xl font-bold">{stats?.totalChallengesCreated ?? 0}</p>
            <p className="text-xs text-muted-foreground">{t('profile.stats.created')}</p>
          </DoneCard>
          <DoneCard className="text-center" hover={false}>
            <Trophy className="w-6 h-6 mx-auto mb-2 text-warning" />
            <p className="text-2xl font-bold">{stats?.totalChallengesJoined ?? 0}</p>
            <p className="text-xs text-muted-foreground">{t('profile.stats.joined')}</p>
          </DoneCard>
          <DoneCard className="text-center" hover={false}>
            <CheckCircle className="w-6 h-6 mx-auto mb-2 text-success" />
            <p className="text-2xl font-bold">{stats?.totalChallengesCompleted ?? 0}</p>
            <p className="text-xs text-muted-foreground">{t('profile.stats.completed')}</p>
          </DoneCard>
          <DoneCard className="text-center" hover={false}>
            <TrendingUp className="w-6 h-6 mx-auto mb-2 text-primary" />
            <p className="text-2xl font-bold">{stats?.successRate ?? 0}%</p>
            <p className="text-xs text-muted-foreground">{t('profile.stats.successRate')}</p>
          </DoneCard>
        </div>

        {/* All Threads - Merged view sorted by most recent activity */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">{t('profile.threads')}</h2>
          {(() => {
            // Combine created challenges and committed challenges into unified threads
            interface ThreadItem {
              id: string;
              threadId: string | null;  // Actual thread UUID
              challengeId: string;
              type: 'created' | 'committed';
              title: string;
              category: string;
              challengeStatus: string;
              progressStatus?: string;
              karmaReward: number;
              durationDays: number;
              timestamp: Date;
              participants?: number;
              deadline?: string | null;
            }

            const threads: ThreadItem[] = [];

            // Add created challenges (with their proposal thread_id)
            userChallenges?.forEach((challenge) => {
              threads.push({
                id: `created-${challenge.id}`,
                threadId: challenge.thread_id,  // Now includes thread_id
                challengeId: challenge.id,
                type: 'created',
                title: challenge.title,
                category: challenge.category,
                challengeStatus: challenge.status,
                karmaReward: challenge.karma_reward,
                durationDays: challenge.duration_days,
                timestamp: new Date(challenge.created_at),
                participants: challenge.start_count,
              });
            });

            // Add committed challenges (with their commitment thread_id)
            // Note: A user can both create AND commit to a challenge - show both threads
            progress?.forEach((p) => {
              const deadline = p.thread_ends_at;

              // If the deadline has passed but the DB status is still "started",
              // we treat it as "failed" for UI so status only appears in ThreadStatusBadge.
              const effectiveProgressStatus =
                p.status === 'started' && deadline && new Date(deadline).getTime() <= Date.now()
                  ? 'failed'
                  : p.status;

              threads.push({
                id: `committed-${p.id}`,
                threadId: p.thread_id, // Now includes thread_id
                challengeId: p.challenge_id,
                type: 'committed',
                title: p.challenge.title,
                category: p.challenge.category,
                challengeStatus: p.challenge.status,
                progressStatus: effectiveProgressStatus,
                karmaReward: p.challenge.karma_reward,
                durationDays: p.challenge.duration_days,
                timestamp: new Date(p.started_at),
                deadline,
              });
            });

            // Sort by timestamp, most recent first
            threads.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

            if (threads.length === 0) {
              return (
                <DoneCard hover={false}>
                  <p className="text-center text-muted-foreground text-sm py-4">
                    {t('profile.noThreads')} {t('profile.noThreadsDescription')}
                  </p>
                </DoneCard>
              );
            }

            return (
              <div className="space-y-3">
                {threads.map((thread) => (
                  <DoneCard
                    key={thread.id}
                    className="cursor-pointer"
                    onClick={() => handleThreadClick(thread.threadId)}
                  >
                    {/* Mobile layout: badges on top, then title+karma row */}
                    <div className="sm:hidden">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <CategoryBadge category={thread.category as ChallengeCategory} showEmoji />
                        <ThreadStatusBadge
                          threadType={thread.type}
                          challengeStatus={thread.challengeStatus}
                          progressStatus={thread.progressStatus}
                        />
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold truncate">{thread.title}</h3>
                          <p className="text-xs text-muted-foreground">
                            {format(thread.timestamp, 'd MMM yyyy', { locale: i18n.language === 'uk' ? uk : enUS })}
                            {thread.type === 'created' && thread.participants !== undefined && (
                              <> • {t('thread.participants', { count: thread.participants })}</>
                            )}
                          </p>
                        </div>
                        <div className="text-right flex items-center gap-2 flex-shrink-0">
                          <div>
                            <p className="text-sm font-medium text-success">
                              {t('profile.karmaReward', { amount: thread.karmaReward })}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {t('profile.challengeDuration', { days: thread.durationDays })}
                            </p>
                            {thread.type === 'committed' && thread.deadline && 
                             thread.progressStatus === 'started' && (
                              <DeadlineIndicator deadline={thread.deadline} compact />
                            )}
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </div>
                    </div>

                    {/* Desktop/Tablet layout: original single-row with inline badges */}
                    <div className="hidden sm:flex items-center gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <CategoryBadge category={thread.category as ChallengeCategory} showEmoji />
                          <ThreadStatusBadge
                            threadType={thread.type}
                            challengeStatus={thread.challengeStatus}
                            progressStatus={thread.progressStatus}
                          />
                        </div>
                        <h3 className="font-semibold truncate">{thread.title}</h3>
                        <p className="text-xs text-muted-foreground">
                          {format(thread.timestamp, 'd MMM yyyy', { locale: i18n.language === 'uk' ? uk : enUS })}
                          {thread.type === 'created' && thread.participants !== undefined && (
                            <> • {t('thread.participants', { count: thread.participants })}</>
                          )}
                        </p>
                      </div>
                      <div className="text-right flex items-center gap-2">
                        <div>
                          <p className="text-sm font-medium text-success">
                            {t('profile.karmaReward', { amount: thread.karmaReward })}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {t('profile.challengeDuration', { days: thread.durationDays })}
                          </p>
                          {thread.type === 'committed' && thread.deadline && 
                           thread.progressStatus === 'started' && (
                            <DeadlineIndicator deadline={thread.deadline} compact />
                          )}
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                  </DoneCard>
                ))}
              </div>
            );
          })()}
        </div>

      </div>

      {/* Edit Profile Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              {t('editProfileModal.title')}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-fullname">{t('editProfileModal.fullName')}</Label>
              <Input
                id="edit-fullname"
                value={editFullName}
                onChange={(e) => setEditFullName(e.target.value)}
                placeholder={t('editProfileModal.fullNamePlaceholder')}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-username">{t('editProfileModal.username')}</Label>
              <Input
                id="edit-username"
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                placeholder={t('editProfileModal.usernamePlaceholder')}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-bio">{t('editProfileModal.bio')}</Label>
              <Textarea
                id="edit-bio"
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                placeholder={t('editProfileModal.bioPlaceholder')}
                rows={3}
              />
            </div>
            
            <div className="flex gap-3 pt-2">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={() => setIsEditModalOpen(false)}
              >
                {t('editProfileModal.cancel')}
              </Button>
              <Button 
                className="flex-1"
                onClick={handleSaveProfile}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('editProfileModal.saving')}
                  </>
                ) : (
                  t('editProfileModal.save')
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Followers Modal */}
      <FollowersModal
        open={followersModalOpen}
        onOpenChange={setFollowersModalOpen}
        profileId={profileId || ''}
        initialTab={followersModalTab}
      />
      
      {/* Commit Modal */}
      <CommitConfirmationModal
        open={showCommitModal}
        onOpenChange={setShowCommitModal}
        challenge={selectedChallengeForCommit}
        onConfirm={handleConfirmCommit}
      />
    </Layout>
  );
};

export default Profile;