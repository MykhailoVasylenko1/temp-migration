import { supabase } from '@/lib/supabaseClient';

export interface FeedPost {
  id: string;
  user_id: string;
  challenge_id: string;
  thread_id: string | null; // The thread this post belongs to
  post_type: 'challenge' | 'update' | 'final_proof';
  content: string | null;
  media_url: string | null;
  media_type: 'image' | 'video' | 'none';
  thumbnail_url: string | null;
  post_status: 'active' | 'pending_review' | 'approved' | 'rejected';
  votes_up: number;
  votes_down: number;
  likes_count: number;
  comments_count: number;
  voting_deadline: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  user: {
    id: string;
    username: string;
    full_name: string;
    avatar_url: string | null;
    karma: number;
  };
  challenge: {
    id: string;
    title: string;
    description: string;
    category: string;
    duration_days: number;
    status: string;
    karma_reward: number;
    deadline: string;
    start_count: number;
    votes_up: number;
    votes_down: number;
    proof_note: string | null;
  };
  // Thread info for navigation
  thread?: {
    id: string;
    type: 'proposal' | 'commitment';
    user_id: string;
  } | null;
  // Computed
  isLiked?: boolean;
  myVote?: boolean | null;
}

export interface FeedOptions {
  limit?: number;
  offset?: number;
  currentUserId?: string;
}

/**
 * Smart Feed Algorithm
 * 
 * REQ-FEED-01: The System shall generate a feed of posts sorted by relevance:
 * Priority 1: Posts from users that the current user Follows
 * Priority 2: New challenges (pending status)
 * Priority 3: High-rated content (by votes_up - votes_down ratio)
 * 
 * All sorted by recency within each priority group
 */
export async function fetchSmartFeed(options: FeedOptions = {}): Promise<FeedPost[]> {
  const { limit = 20, offset = 0, currentUserId } = options;

  // Step 1: Get the list of users the current user follows
  let followingIds: string[] = [];
  
  if (currentUserId) {
    // First get the profile id for the current user
    const { data: currentProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', currentUserId)
      .single();

    if (currentProfile) {
      const { data: follows } = await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', currentProfile.id);
      
      followingIds = (follows || []).map(f => f.following_id);
    }
  }

  // Step 2: Fetch posts with user, challenge, and thread data
  const { data: posts, error } = await supabase
    .from('posts')
    .select(`
      *,
      user:profiles!posts_user_id_fkey (
        id,
        username,
        full_name,
        avatar_url,
        karma
      ),
      challenge:challenges!posts_challenge_id_fkey (
        id,
        title,
        description,
        category,
        duration_days,
        status,
        karma_reward,
        deadline,
        start_count,
        votes_up,
        votes_down,
        proof_note
      ),
      thread:threads!posts_thread_id_fkey (
        id,
        type,
        user_id
      )
    `)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error('Error fetching feed:', error);
    throw error;
  }

  if (!posts || posts.length === 0) {
    return [];
  }

  // Step 3: Apply smart sorting algorithm
  const scoredPosts = posts.map(post => {
    let score = 0;
    const now = new Date();
    const postDate = new Date(post.created_at);
    const hoursOld = (now.getTime() - postDate.getTime()) / (1000 * 60 * 60);
    
    // Priority 1: From followed users (+100 base score)
    if (followingIds.includes(post.user_id)) {
      score += 100;
    }
    
    // Priority 2: New challenges (pending) (+50 base score)
    if (post.post_type === 'challenge' && post.challenge?.status === 'pending') {
      score += 50;
    }
    
    // Priority 3: High engagement (+1 per net upvote, +0.5 per like)
    const netVotes = (post.votes_up || 0) - (post.votes_down || 0);
    score += netVotes * 1;
    score += (post.likes_count || 0) * 0.5;
    score += (post.comments_count || 0) * 0.3;
    
    // Recency bonus (decay over time)
    // Posts less than 24 hours old get bonus
    if (hoursOld < 24) {
      score += (24 - hoursOld) * 2; // Up to +48 for very recent posts
    }
    
    // Final proof posts get slight boost
    if (post.post_type === 'final_proof') {
      score += 10;
    }
    
    return {
      ...post,
      _score: score
    };
  });

  // Sort by score (descending)
  scoredPosts.sort((a, b) => b._score - a._score);

  // Step 4: If user is logged in, check their likes and votes
  let likedPostIds: Set<string> = new Set();
  let userVotes: Map<string, boolean> = new Map();

  if (currentUserId) {
    const { data: currentProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', currentUserId)
      .single();

    if (currentProfile) {
      const postIds = scoredPosts.map(p => p.id);
      
      // Get user's likes
      const { data: likes } = await supabase
        .from('likes')
        .select('post_id')
        .eq('user_id', currentProfile.id)
        .in('post_id', postIds);
      
      likedPostIds = new Set((likes || []).map(l => l.post_id));

      // Get user's votes on posts
      const { data: votes } = await supabase
        .from('votes')
        .select('post_id, verdict')
        .eq('user_id', currentProfile.id)
        .in('post_id', postIds);
      
      (votes || []).forEach(v => {
        if (v.post_id) {
          userVotes.set(v.post_id, v.verdict);
        }
      });
    }
  }

  // Map to final format
  return scoredPosts.map(post => ({
    id: post.id,
    user_id: post.user_id,
    challenge_id: post.challenge_id,
    thread_id: post.thread_id,
    post_type: post.post_type,
    content: post.content,
    media_url: post.media_url,
    media_type: post.media_type,
    thumbnail_url: post.thumbnail_url,
    post_status: post.post_status,
    votes_up: post.votes_up,
    votes_down: post.votes_down,
    likes_count: post.likes_count,
    comments_count: post.comments_count,
    voting_deadline: post.voting_deadline,
    created_at: post.created_at,
    updated_at: post.updated_at,
    user: post.user,
    challenge: post.challenge,
    thread: post.thread,
    isLiked: likedPostIds.has(post.id),
    myVote: userVotes.get(post.id) ?? null,
  }));
}

/**
 * Fetch posts for a specific challenge (thread view)
 */
export async function fetchChallengeThread(challengeId: string, currentUserId?: string): Promise<FeedPost[]> {
  const { data: posts, error } = await supabase
    .from('posts')
    .select(`
      *,
      user:profiles!posts_user_id_fkey (
        id,
        username,
        full_name,
        avatar_url,
        karma
      ),
      challenge:challenges!posts_challenge_id_fkey (
        id,
        title,
        description,
        category,
        duration_days,
        status,
        karma_reward,
        deadline,
        start_count,
        votes_up,
        votes_down,
        proof_note
      )
    `)
    .eq('challenge_id', challengeId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error fetching thread:', error);
    throw error;
  }

  if (!posts || posts.length === 0) {
    return [];
  }

  // If user is logged in, fetch their likes and votes
  let likedPostIds: Set<string> = new Set();
  let userVotes: Map<string, boolean> = new Map();

  if (currentUserId) {
    const { data: currentProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', currentUserId)
      .single();

    if (currentProfile) {
      const postIds = posts.map(p => p.id);
      
      // Get user's likes
      const { data: likes } = await supabase
        .from('likes')
        .select('post_id')
        .eq('user_id', currentProfile.id)
        .in('post_id', postIds);
      
      likedPostIds = new Set((likes || []).map(l => l.post_id));

      // Get user's votes on posts
      const { data: votes } = await supabase
        .from('votes')
        .select('post_id, verdict')
        .eq('user_id', currentProfile.id)
        .in('post_id', postIds);
      
      (votes || []).forEach(v => {
        if (v.post_id) {
          userVotes.set(v.post_id, v.verdict);
        }
      });
    }
  }

  return posts.map(post => ({
    ...post,
    isLiked: likedPostIds.has(post.id),
    myVote: userVotes.get(post.id) ?? null,
  })) as FeedPost[];
}

/**
 * Fetch posts by a specific user
 */
export async function fetchUserPosts(profileId: string, limit = 20, currentUserId?: string): Promise<FeedPost[]> {
  const { data: posts, error } = await supabase
    .from('posts')
    .select(`
      *,
      user:profiles!posts_user_id_fkey (
        id,
        username,
        full_name,
        avatar_url,
        karma
      ),
      challenge:challenges!posts_challenge_id_fkey (
        id,
        title,
        description,
        category,
        duration_days,
        status,
        karma_reward,
        deadline,
        start_count,
        votes_up,
        votes_down,
        proof_note
      )
    `)
    .eq('user_id', profileId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching user posts:', error);
    throw error;
  }

  if (!posts || posts.length === 0) {
    return [];
  }

  // If user is logged in, fetch their likes and votes
  let likedPostIds: Set<string> = new Set();
  let userVotes: Map<string, boolean> = new Map();

  if (currentUserId) {
    const { data: currentProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', currentUserId)
      .single();

    if (currentProfile) {
      const postIds = posts.map(p => p.id);
      
      // Get user's likes
      const { data: likes } = await supabase
        .from('likes')
        .select('post_id')
        .eq('user_id', currentProfile.id)
        .in('post_id', postIds);
      
      likedPostIds = new Set((likes || []).map(l => l.post_id));

      // Get user's votes on posts
      const { data: votes } = await supabase
        .from('votes')
        .select('post_id, verdict')
        .eq('user_id', currentProfile.id)
        .in('post_id', postIds);
      
      (votes || []).forEach(v => {
        if (v.post_id) {
          userVotes.set(v.post_id, v.verdict);
        }
      });
    }
  }

  return posts.map(post => ({
    ...post,
    isLiked: likedPostIds.has(post.id),
    myVote: userVotes.get(post.id) ?? null,
  })) as FeedPost[];
}
