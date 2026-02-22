import { supabase } from '@/lib/supabaseClient';

export type MinimalNotification = {
  notification_type: string;
  related_id: string | null;
};

/**
 * Returns a react-router compatible `to` string for a given notification.
 * For like/comment notifications, resolves the post's thread and navigates to
 * the thread owner's profile page with the thread open.
 */
export async function getNotificationDestination(
  notification: MinimalNotification
): Promise<string | null> {
  const type = notification.notification_type;
  const relatedId = notification.related_id;

  if (!type) return null;

  switch (type) {
    case 'follow':
      return relatedId ? `/profile/${relatedId}` : null;

    case 'like':
    case 'comment': {
      if (!relatedId) return null;

      // Get the post's thread_id
      const { data: post, error: postError } = await supabase
        .from('posts')
        .select('thread_id')
        .eq('id', relatedId)
        .maybeSingle();

      if (postError || !post || !post.thread_id) return null;

      // Get the thread owner's profile id
      const { data: thread, error: threadError } = await supabase
        .from('threads')
        .select('user_id')
        .eq('id', post.thread_id)
        .maybeSingle();

      if (threadError || !thread) return null;

      // Navigate to the thread owner's profile with the thread open
      return `/profile/${thread.user_id}?thread=${post.thread_id}`;
    }

    case 'proof_approved':
    case 'proof_rejected': {
      // related_id could be either a thread_id OR a challenge_id (for auto-failed challenges)
      if (!relatedId) return null;

      // First, try to find a thread with this ID directly
      const { data: thread, error: threadError } = await supabase
        .from('threads')
        .select('user_id')
        .eq('id', relatedId)
        .maybeSingle();

      if (!threadError && thread) {
        return `/profile/${thread.user_id}?thread=${relatedId}`;
      }

      // If not found as thread_id, the related_id is a challenge_id
      // For auto-failed challenges, we need to find the FAILED commitment thread
      const { data: failedThread } = await supabase
        .from('threads')
        .select('id, user_id')
        .eq('challenge_id', relatedId)
        .eq('type', 'commitment')
        .eq('status', 'failed')
        .limit(1);

      if (failedThread && failedThread.length > 0) {
        return `/profile/${failedThread[0].user_id}?thread=${failedThread[0].id}`;
      }

      // Fallback: try any commitment thread for this challenge
      const { data: anyThread } = await supabase
        .from('threads')
        .select('id, user_id')
        .eq('challenge_id', relatedId)
        .eq('type', 'commitment')
        .limit(1);

      if (anyThread && anyThread.length > 0) {
        return `/profile/${anyThread[0].user_id}?thread=${anyThread[0].id}`;
      }

      return null;
    }

    case 'challenge_approved':
    case 'challenge_rejected':
    case 'new_participant':
    case 'voting_result': {
      // related_id is the challenge_id - find the proposal thread for it
      if (!relatedId) return null;

      const { data: thread, error } = await supabase
        .from('threads')
        .select('id, user_id')
        .eq('challenge_id', relatedId)
        .eq('type', 'proposal')
        .maybeSingle();

      if (error || !thread) return null;

      return `/profile/${thread.user_id}?thread=${thread.id}`;
    }

    default:
      return '/notifications';
  }
}
