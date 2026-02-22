-- ============================================
-- COMPLETE DATABASE MIGRATION SCRIPT
-- For: Really Done App
-- Run this in your Supabase SQL Editor
-- ============================================

-- ============================================
-- STEP 1: CREATE ENUMS
-- ============================================

CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TYPE public.challenge_category AS ENUM (
  'health', 'fitness', 'learning', 'productivity', 
  'creativity', 'social', 'finance', 'mindfulness', 'other'
);

CREATE TYPE public.challenge_status AS ENUM ('pending', 'active', 'rejected', 'completed');

CREATE TYPE public.media_type AS ENUM ('image', 'video', 'none');

CREATE TYPE public.notification_type AS ENUM (
  'follow', 'like', 'comment', 'challenge_approved', 'challenge_rejected',
  'proof_approved', 'proof_rejected', 'new_participant', 'voting_result'
);

CREATE TYPE public.post_status AS ENUM ('active', 'pending_review', 'approved', 'rejected');

CREATE TYPE public.post_type AS ENUM ('challenge', 'update', 'final_proof');

CREATE TYPE public.progress_status AS ENUM ('started', 'pending_review', 'succeeded', 'failed');

CREATE TYPE public.thread_status AS ENUM ('voting', 'approved', 'rejected', 'in_progress', 'completed', 'failed');

CREATE TYPE public.thread_type AS ENUM ('proposal', 'commitment');

-- ============================================
-- STEP 2: CREATE TABLES
-- ============================================

-- Profiles table (linked to auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  username text NOT NULL UNIQUE,
  full_name text NOT NULL,
  avatar_url text,
  bio text,
  karma integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- User roles table (for admin/moderator privileges)
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Challenges table
CREATE TABLE public.challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  category public.challenge_category NOT NULL DEFAULT 'other',
  duration_days integer NOT NULL,
  deadline timestamptz NOT NULL,
  voting_ends_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  status public.challenge_status NOT NULL DEFAULT 'pending',
  start_count integer NOT NULL DEFAULT 0,
  success_count integer NOT NULL DEFAULT 0,
  votes_up integer NOT NULL DEFAULT 0,
  votes_down integer NOT NULL DEFAULT 0,
  karma_reward integer NOT NULL DEFAULT 1,
  is_official boolean NOT NULL DEFAULT false,
  proof_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Threads table (for challenge proposals and commitments)
CREATE TABLE public.threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  challenge_id uuid REFERENCES public.challenges(id) ON DELETE CASCADE,
  type public.thread_type NOT NULL,
  status public.thread_status NOT NULL DEFAULT 'voting',
  commitment_note text,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Posts table
CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  challenge_id uuid REFERENCES public.challenges(id) ON DELETE CASCADE NOT NULL,
  thread_id uuid REFERENCES public.threads(id) ON DELETE SET NULL,
  post_type public.post_type NOT NULL,
  content text,
  media_url text,
  media_type public.media_type NOT NULL DEFAULT 'none',
  thumbnail_url text,
  post_status public.post_status NOT NULL DEFAULT 'active',
  votes_up integer NOT NULL DEFAULT 0,
  votes_down integer NOT NULL DEFAULT 0,
  likes_count integer NOT NULL DEFAULT 0,
  comments_count integer NOT NULL DEFAULT 0,
  voting_deadline timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- User progress table
CREATE TABLE public.user_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  challenge_id uuid REFERENCES public.challenges(id) ON DELETE CASCADE NOT NULL,
  status public.progress_status NOT NULL DEFAULT 'started',
  commitment_note text,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (user_id, challenge_id)
);

-- Votes table
CREATE TABLE public.votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  challenge_id uuid REFERENCES public.challenges(id) ON DELETE CASCADE,
  post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE,
  verdict boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, challenge_id),
  UNIQUE (user_id, post_id)
);

-- Likes table
CREATE TABLE public.likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, post_id)
);

-- Comments table
CREATE TABLE public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Follows table
CREATE TABLE public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  following_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (follower_id, following_id),
  CHECK (follower_id != following_id)
);

-- Notifications table
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  notification_type public.notification_type NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  related_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================
-- STEP 3: CREATE INDEXES
-- ============================================

CREATE INDEX idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX idx_challenges_creator_id ON public.challenges(creator_id);
CREATE INDEX idx_challenges_status ON public.challenges(status);
CREATE INDEX idx_posts_user_id ON public.posts(user_id);
CREATE INDEX idx_posts_challenge_id ON public.posts(challenge_id);
CREATE INDEX idx_posts_thread_id ON public.posts(thread_id);
CREATE INDEX idx_posts_created_at ON public.posts(created_at DESC);
CREATE INDEX idx_threads_user_id ON public.threads(user_id);
CREATE INDEX idx_threads_challenge_id ON public.threads(challenge_id);
CREATE INDEX idx_comments_post_id ON public.comments(post_id);
CREATE INDEX idx_likes_post_id ON public.likes(post_id);
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_is_read ON public.notifications(is_read);
CREATE INDEX idx_user_progress_user_id ON public.user_progress(user_id);
CREATE INDEX idx_user_progress_challenge_id ON public.user_progress(challenge_id);

-- ============================================
-- STEP 4: CREATE FUNCTIONS
-- ============================================

-- Function: Auto-create profile on user signup (CRITICAL!)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, username, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', 'New User'),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$;

-- Function: Update updated_at column
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Function: Check if user has a specific role
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function: Check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = 'admin'
  )
$$;

-- Function: Update like count on posts
CREATE OR REPLACE FUNCTION public.update_like_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts SET likes_count = likes_count - 1 WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$;

-- Function: Update comment count on posts
CREATE OR REPLACE FUNCTION public.update_comment_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts SET comments_count = comments_count - 1 WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$;

-- Function: Update vote counts on posts
CREATE OR REPLACE FUNCTION public.update_post_vote_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.post_id IS NOT NULL THEN
    IF NEW.verdict THEN
      UPDATE public.posts SET votes_up = votes_up + 1 WHERE id = NEW.post_id;
    ELSE
      UPDATE public.posts SET votes_down = votes_down + 1 WHERE id = NEW.post_id;
    END IF;
  ELSIF TG_OP = 'DELETE' AND OLD.post_id IS NOT NULL THEN
    IF OLD.verdict THEN
      UPDATE public.posts SET votes_up = votes_up - 1 WHERE id = OLD.post_id;
    ELSE
      UPDATE public.posts SET votes_down = votes_down - 1 WHERE id = OLD.post_id;
    END IF;
  ELSIF TG_OP = 'UPDATE' AND NEW.post_id IS NOT NULL THEN
    IF OLD.verdict != NEW.verdict THEN
      IF NEW.verdict THEN
        UPDATE public.posts SET votes_up = votes_up + 1, votes_down = votes_down - 1 WHERE id = NEW.post_id;
      ELSE
        UPDATE public.posts SET votes_down = votes_down + 1, votes_up = votes_up - 1 WHERE id = NEW.post_id;
      END IF;
    END IF;
  END IF;
  RETURN NULL;
END;
$$;

-- Function: Update vote counts on challenges
CREATE OR REPLACE FUNCTION public.update_challenge_vote_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.challenge_id IS NOT NULL THEN
    IF NEW.verdict THEN
      UPDATE public.challenges SET votes_up = votes_up + 1 WHERE id = NEW.challenge_id;
    ELSE
      UPDATE public.challenges SET votes_down = votes_down + 1 WHERE id = NEW.challenge_id;
    END IF;
  ELSIF TG_OP = 'DELETE' AND OLD.challenge_id IS NOT NULL THEN
    IF OLD.verdict THEN
      UPDATE public.challenges SET votes_up = votes_up - 1 WHERE id = OLD.challenge_id;
    ELSE
      UPDATE public.challenges SET votes_down = votes_down - 1 WHERE id = OLD.challenge_id;
    END IF;
  ELSIF TG_OP = 'UPDATE' AND NEW.challenge_id IS NOT NULL THEN
    IF OLD.verdict != NEW.verdict THEN
      IF NEW.verdict THEN
        UPDATE public.challenges SET votes_up = votes_up + 1, votes_down = votes_down - 1 WHERE id = NEW.challenge_id;
      ELSE
        UPDATE public.challenges SET votes_down = votes_down + 1, votes_up = votes_up - 1 WHERE id = NEW.challenge_id;
      END IF;
    END IF;
  END IF;
  RETURN NULL;
END;
$$;

-- Function: Update start count on challenges
CREATE OR REPLACE FUNCTION public.update_challenge_start_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.challenges SET start_count = start_count + 1 WHERE id = NEW.challenge_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.challenges SET start_count = start_count - 1 WHERE id = OLD.challenge_id;
  END IF;
  RETURN NULL;
END;
$$;

-- Function: Create thread for challenge posts
CREATE OR REPLACE FUNCTION public.ensure_thread_for_challenge_post()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_thread_id uuid;
  computed_ends_at timestamptz;
BEGIN
  IF NEW.post_type = 'challenge' AND NEW.thread_id IS NULL THEN
    SELECT COALESCE(
      NEW.voting_deadline,
      (SELECT voting_ends_at FROM public.challenges WHERE id = NEW.challenge_id)
    )
    INTO computed_ends_at;

    INSERT INTO public.threads (user_id, challenge_id, type, status, ends_at)
    VALUES (NEW.user_id, NEW.challenge_id, 'proposal', 'voting', computed_ends_at)
    RETURNING id INTO new_thread_id;

    NEW.thread_id := new_thread_id;
  END IF;

  RETURN NEW;
END;
$$;

-- Function: Update thread status on final proof
CREATE OR REPLACE FUNCTION public.update_thread_on_final_proof()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.post_type = 'final_proof' AND NEW.thread_id IS NOT NULL THEN
    UPDATE public.threads 
    SET status = 'voting'
    WHERE id = NEW.thread_id 
    AND type = 'commitment'
    AND status = 'in_progress';
    
    UPDATE public.user_progress
    SET status = 'pending_review'
    WHERE user_id = NEW.user_id 
    AND challenge_id = NEW.challenge_id
    AND status = 'started';
  END IF;
  
  RETURN NEW;
END;
$$;

-- Function: Create follow notification
CREATE OR REPLACE FUNCTION public.create_follow_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  follower_name TEXT;
BEGIN
  SELECT full_name INTO follower_name FROM profiles WHERE id = NEW.follower_id;
  
  INSERT INTO notifications (user_id, notification_type, title, message, related_id)
  VALUES (
    NEW.following_id,
    'follow',
    'New Follower! 👋',
    follower_name || ' started following you.',
    NEW.follower_id
  );
  
  RETURN NEW;
END;
$$;

-- Function: Create like notification
CREATE OR REPLACE FUNCTION public.create_like_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  liker_name TEXT;
  post_owner_id UUID;
BEGIN
  SELECT full_name INTO liker_name FROM profiles WHERE id = NEW.user_id;
  SELECT user_id INTO post_owner_id FROM posts WHERE id = NEW.post_id;
  
  IF post_owner_id != NEW.user_id THEN
    INSERT INTO notifications (user_id, notification_type, title, message, related_id)
    VALUES (
      post_owner_id,
      'like',
      'New Like ❤️',
      liker_name || ' liked your post.',
      NEW.post_id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Function: Create comment notification
CREATE OR REPLACE FUNCTION public.create_comment_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  commenter_name TEXT;
  post_owner_id UUID;
BEGIN
  SELECT full_name INTO commenter_name FROM profiles WHERE id = NEW.user_id;
  SELECT user_id INTO post_owner_id FROM posts WHERE id = NEW.post_id;
  
  IF post_owner_id != NEW.user_id THEN
    INSERT INTO notifications (user_id, notification_type, title, message, related_id)
    VALUES (
      post_owner_id,
      'comment',
      'New Comment 💬',
      commenter_name || ' commented on your post.',
      NEW.post_id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Function: Process challenge voting
CREATE OR REPLACE FUNCTION public.process_challenge_voting()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  rec RECORD;
  approval_threshold NUMERIC := 0.5;
  total_votes INTEGER;
  approval_rate NUMERIC;
BEGIN
  FOR rec IN
    SELECT
      c.id AS challenge_id,
      c.creator_id AS creator_id,
      c.title AS title,
      c.voting_ends_at AS voting_ends_at,
      p.id AS voting_post_id,
      p.thread_id AS thread_id,
      p.votes_up AS votes_up,
      p.votes_down AS votes_down,
      pr.full_name AS creator_name
    FROM public.challenges c
    JOIN public.posts p ON p.challenge_id = c.id AND p.post_type = 'challenge'
    JOIN public.profiles pr ON pr.id = c.creator_id
    WHERE c.status = 'pending'
      AND c.voting_ends_at <= now()
  LOOP
    total_votes := COALESCE(rec.votes_up, 0) + COALESCE(rec.votes_down, 0);

    IF total_votes > 0 THEN
      approval_rate := COALESCE(rec.votes_up, 0)::numeric / total_votes;
    ELSE
      approval_rate := 1;
    END IF;

    IF approval_rate >= approval_threshold THEN
      UPDATE public.challenges SET status = 'active' WHERE id = rec.challenge_id;
      UPDATE public.posts SET post_status = 'approved' WHERE id = rec.voting_post_id;

      IF rec.thread_id IS NOT NULL THEN
        UPDATE public.threads SET status = 'approved' WHERE id = rec.thread_id;
      END IF;

      INSERT INTO public.notifications (user_id, notification_type, title, message, related_id)
      VALUES (
        rec.creator_id,
        'challenge_approved',
        'Challenge Approved! 🎉',
        'Your challenge "' || rec.title || '" has been approved!',
        rec.challenge_id
      );
    ELSE
      UPDATE public.challenges SET status = 'rejected' WHERE id = rec.challenge_id;
      UPDATE public.posts SET post_status = 'rejected' WHERE id = rec.voting_post_id;

      IF rec.thread_id IS NOT NULL THEN
        UPDATE public.threads SET status = 'rejected' WHERE id = rec.thread_id;
      END IF;

      INSERT INTO public.notifications (user_id, notification_type, title, message, related_id)
      VALUES (
        rec.creator_id,
        'challenge_rejected',
        'Challenge Not Approved',
        'Your challenge "' || rec.title || '" did not receive enough support.',
        rec.challenge_id
      );
    END IF;
  END LOOP;
END;
$$;

-- Function: Process proof voting
CREATE OR REPLACE FUNCTION public.process_proof_voting()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  post_record RECORD;
  approval_threshold NUMERIC := 0.5;
  total_votes INTEGER;
  approval_rate NUMERIC;
  thread_record RECORD;
BEGIN
  FOR post_record IN 
    SELECT p.*, c.karma_reward, c.title as challenge_title
    FROM posts p
    JOIN challenges c ON c.id = p.challenge_id
    WHERE p.post_type = 'final_proof'
    AND p.post_status = 'pending_review'
    AND p.voting_deadline IS NOT NULL
    AND p.voting_deadline <= NOW()
  LOOP
    total_votes := post_record.votes_up + post_record.votes_down;
    
    IF total_votes > 0 THEN
      approval_rate := post_record.votes_up::NUMERIC / total_votes;
    ELSE
      approval_rate := 0;
    END IF;
    
    SELECT * INTO thread_record FROM threads WHERE id = post_record.thread_id;
    
    IF approval_rate >= approval_threshold THEN
      UPDATE posts SET post_status = 'approved' WHERE id = post_record.id;
      UPDATE user_progress SET status = 'succeeded', completed_at = NOW()
        WHERE user_id = post_record.user_id AND challenge_id = post_record.challenge_id;
      UPDATE challenges SET success_count = success_count + 1 WHERE id = post_record.challenge_id;
      UPDATE profiles SET karma = karma + post_record.karma_reward WHERE id = post_record.user_id;
      
      IF thread_record.id IS NOT NULL THEN
        UPDATE threads SET status = 'completed' WHERE id = thread_record.id;
      END IF;
      
      INSERT INTO notifications (user_id, notification_type, title, message, related_id)
      VALUES (
        post_record.user_id,
        'proof_approved',
        'Challenge Completed! 🏆',
        'Your proof for "' || post_record.challenge_title || '" was approved! +' || post_record.karma_reward || ' karma!',
        post_record.id
      );
    ELSE
      UPDATE posts SET post_status = 'rejected' WHERE id = post_record.id;
      UPDATE user_progress SET status = 'failed', completed_at = NOW()
        WHERE user_id = post_record.user_id AND challenge_id = post_record.challenge_id;
      
      IF thread_record.id IS NOT NULL THEN
        UPDATE threads SET status = 'failed' WHERE id = thread_record.id;
      END IF;
      
      INSERT INTO notifications (user_id, notification_type, title, message, related_id)
      VALUES (
        post_record.user_id,
        'proof_rejected',
        'Proof Not Approved',
        'Your proof for "' || post_record.challenge_title || '" was not approved.',
        post_record.id
      );
    END IF;
  END LOOP;
END;
$$;

-- ============================================
-- STEP 5: CREATE TRIGGERS
-- ============================================

-- Trigger: Auto-create profile on user signup (CRITICAL!)
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger: Update timestamps
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_posts_updated_at
  BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: Like count
CREATE TRIGGER update_likes_count
  AFTER INSERT OR DELETE ON public.likes
  FOR EACH ROW EXECUTE FUNCTION public.update_like_count();

-- Trigger: Comment count
CREATE TRIGGER update_comments_count
  AFTER INSERT OR DELETE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.update_comment_count();

-- Trigger: Post vote count
CREATE TRIGGER update_post_votes
  AFTER INSERT OR UPDATE OR DELETE ON public.votes
  FOR EACH ROW EXECUTE FUNCTION public.update_post_vote_count();

-- Trigger: Challenge vote count
CREATE TRIGGER update_challenge_votes
  AFTER INSERT OR UPDATE OR DELETE ON public.votes
  FOR EACH ROW EXECUTE FUNCTION public.update_challenge_vote_count();

-- Trigger: Challenge start count
CREATE TRIGGER update_start_count
  AFTER INSERT OR DELETE ON public.user_progress
  FOR EACH ROW EXECUTE FUNCTION public.update_challenge_start_count();

-- Trigger: Create thread for challenge posts
CREATE TRIGGER ensure_thread_for_challenge
  BEFORE INSERT ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.ensure_thread_for_challenge_post();

-- Trigger: Update thread on final proof
CREATE TRIGGER update_thread_on_proof
  AFTER INSERT ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.update_thread_on_final_proof();

-- Trigger: Follow notifications
CREATE TRIGGER on_follow_created
  AFTER INSERT ON public.follows
  FOR EACH ROW EXECUTE FUNCTION public.create_follow_notification();

-- Trigger: Like notifications
CREATE TRIGGER on_like_created
  AFTER INSERT ON public.likes
  FOR EACH ROW EXECUTE FUNCTION public.create_like_notification();

-- Trigger: Comment notifications
CREATE TRIGGER on_comment_created
  AFTER INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.create_comment_notification();

-- ============================================
-- STEP 6: ENABLE ROW LEVEL SECURITY
-- ============================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 7: CREATE RLS POLICIES
-- ============================================

-- PROFILES policies
CREATE POLICY "Profiles are publicly viewable"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = user_id);

-- USER_ROLES policies
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

-- CHALLENGES policies
CREATE POLICY "Challenges are viewable by everyone"
  ON public.challenges FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create challenges"
  ON public.challenges FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    creator_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Creators can update their own challenges"
  ON public.challenges FOR UPDATE
  USING (creator_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- THREADS policies
CREATE POLICY "Threads are viewable by everyone"
  ON public.threads FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create threads"
  ON public.threads FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can update their own threads"
  ON public.threads FOR UPDATE
  USING (user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- POSTS policies
CREATE POLICY "Posts are viewable by everyone"
  ON public.posts FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create posts"
  ON public.posts FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can update their own posts"
  ON public.posts FOR UPDATE
  USING (user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "Users can delete their own posts"
  ON public.posts FOR DELETE
  USING (user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- USER_PROGRESS policies
CREATE POLICY "User progress is viewable by everyone"
  ON public.user_progress FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create their own progress"
  ON public.user_progress FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can update their own progress"
  ON public.user_progress FOR UPDATE
  USING (user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- VOTES policies
CREATE POLICY "Votes are viewable by everyone"
  ON public.votes FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create votes"
  ON public.votes FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can update their own votes"
  ON public.votes FOR UPDATE
  USING (user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "Users can delete their own votes"
  ON public.votes FOR DELETE
  USING (user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- LIKES policies
CREATE POLICY "Likes are viewable by everyone"
  ON public.likes FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create likes"
  ON public.likes FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can delete their own likes"
  ON public.likes FOR DELETE
  USING (user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- COMMENTS policies
CREATE POLICY "Comments are viewable by everyone"
  ON public.comments FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create comments"
  ON public.comments FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can delete their own comments"
  ON public.comments FOR DELETE
  USING (user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- FOLLOWS policies
CREATE POLICY "Follows are viewable by everyone"
  ON public.follows FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create follows"
  ON public.follows FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    follower_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can delete their own follows"
  ON public.follows FOR DELETE
  USING (follower_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- NOTIFICATIONS policies
CREATE POLICY "Users can view their own notifications"
  ON public.notifications FOR SELECT
  USING (user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "Users can update their own notifications"
  ON public.notifications FOR UPDATE
  USING (user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));

-- ============================================
-- STEP 8: CREATE STORAGE BUCKETS
-- ============================================

INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', false);
INSERT INTO storage.buckets (id, name, public) VALUES ('post-images', 'post-images', true);

-- Storage policies for avatars
CREATE POLICY "Avatar images are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Storage policies for post-images
CREATE POLICY "Post images are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'post-images');

CREATE POLICY "Authenticated users can upload post images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'post-images' AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can delete their own post images"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'post-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ============================================
-- DONE! Your database is now ready.
-- ============================================
