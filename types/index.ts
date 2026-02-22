// User types
export interface User {
  id: string;
  username: string;
  fullName: string;
  avatarUrl?: string;
  karma: number;
  createdAt: Date;
  bio?: string;
}

// Challenge status enum
export type ChallengeStatus = 'pending' | 'active' | 'rejected' | 'completed';

// Challenge category enum
export type ChallengeCategory = 
  | 'health' 
  | 'fitness' 
  | 'learning' 
  | 'productivity' 
  | 'creativity' 
  | 'social' 
  | 'finance' 
  | 'mindfulness'
  | 'other';

// Challenge types
export interface Challenge {
  id: string;
  creatorId: string;
  creator: User;
  title: string;
  description: string;
  category: ChallengeCategory;
  durationDays: number;
  proofNote: string;
  status: ChallengeStatus;
  startCount: number;
  successCount: number;
  votesUp: number;
  votesDown: number;
  isOfficial: boolean;
  createdAt: Date;
  deadline: Date;
  karmaReward: number;
}

// Post type enum
export type PostType = 'challenge' | 'update' | 'final_proof';

// Post status enum
export type PostStatus = 'active' | 'pending_review' | 'approved' | 'rejected';

// Media type enum
export type MediaType = 'image' | 'video' | 'none';

// Post types
export interface Post {
  id: string;
  userId: string;
  user: User;
  challengeId: string;
  challenge?: Challenge;
  postType: PostType;
  imageUrl?: string;
  mediaUrl?: string;
  mediaType: MediaType;
  thumbnailUrl?: string;
  content?: string;
  postStatus: PostStatus;
  votesUp: number;
  votesDown: number;
  likesCount: number;
  commentsCount: number;
  isLiked?: boolean;
  myVote?: boolean | null;
  createdAt: Date;
  votingDeadline?: Date;
}

// Comment types
export interface Comment {
  id: string;
  userId: string;
  user: User;
  postId: string;
  content: string;
  createdAt: Date;
}

// User progress bridge
export type ProgressStatus = 'started' | 'pending_review' | 'succeeded' | 'failed';

export interface UserProgress {
  id: string;
  userId: string;
  challengeId: string;
  challenge: Challenge;
  status: ProgressStatus;
  mediaType?: MediaType;
  contentUrl?: string;
  commitmentNote?: string;
  startedAt: Date;
  completedAt?: Date;
}

// Notification types
export type NotificationType = 
  | 'follow' 
  | 'like' 
  | 'comment' 
  | 'challenge_approved' 
  | 'challenge_rejected' 
  | 'proof_approved' 
  | 'proof_rejected'
  | 'new_participant'
  | 'voting_result';

export interface Notification {
  id: string;
  userId: string;
  relatedId: string;
  notificationType: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
}

// Follow relationship
export interface Follow {
  followerId: string;
  followingId: string;
  createdAt: Date;
}

// Vote types
export interface Vote {
  userId: string;
  challengeId?: string;
  postId?: string;
  verdict: boolean;
  createdAt: Date;
}

// Like types
export interface Like {
  id: string;
  userId: string;
  postId: string;
  createdAt: Date;
}

// Feed item (polymorphic)
export type FeedItem = Post;

// Thread types - New architecture for grouping posts
export type ThreadType = 'proposal' | 'commitment';
export type ThreadStatus = 'voting' | 'approved' | 'rejected' | 'in_progress' | 'completed' | 'failed';

export interface Thread {
  id: string;
  userId: string;
  user: User;
  challengeId?: string;
  challenge?: Challenge;
  type: ThreadType;
  status: ThreadStatus;
  commitmentNote?: string;
  createdAt: Date;
  endsAt?: Date;
}

// User stats
export interface UserStats {
  totalChallengesCreated: number;
  totalChallengesJoined: number;
  totalChallengesCompleted: number;
  successRate: number;
  followersCount: number;
  followingCount: number;
}
