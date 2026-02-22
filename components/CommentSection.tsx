import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ClickableAvatar } from '@/components/ClickableAvatar';
import { useAuth } from '@/contexts/AuthContext';
import { useAuthPrompt } from '@/contexts/AuthPromptContext';
import { useAddComment } from '@/hooks/useComments';
import { formatDistanceToNow } from 'date-fns';
import { uk, enUS } from 'date-fns/locale';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface CommentData {
  id: string;
  content: string;
  created_at?: string;
  createdAt?: Date;
  user_id?: string;
  userId?: string;
  user?: {
    id?: string;
    username: string;
    full_name?: string;
    fullName?: string;
    avatar_url?: string | null;
    avatarUrl?: string;
  };
}

interface CommentSectionProps {
  postId?: string;
  comments: CommentData[];
  showAll?: boolean;
}

export function CommentSection({ postId, comments, showAll = false }: CommentSectionProps) {
  const { t, i18n } = useTranslation();
  const { profile } = useAuth();
  const { requireAuth } = useAuthPrompt();
  const addComment = useAddComment();
  const [newComment, setNewComment] = useState('');
  const [showAllComments, setShowAllComments] = useState(showAll);
  const dateLocale = i18n.language === 'uk' ? uk : enUS;

  const displayedComments = showAllComments ? comments : comments.slice(-2);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth('add a comment')) return;
    if (!newComment.trim()) return;
    if (!postId) {
      toast.error(t('comments.cannotAdd'));
      return;
    }
    if (!profile) {
      toast.error(t('comments.mustBeLoggedIn'));
      return;
    }

    try {
      await addComment.mutateAsync({ postId, content: newComment.trim() });
      setNewComment('');
      toast.success(t('comments.added'));
    } catch (error) {
      toast.error(t('comments.addFailed'));
    }
  };

  return (
    <div className="mt-3 pt-3">
      {comments.length > 0 && (
        <div className="space-y-3 mb-3">
          {!showAllComments && comments.length > 2 && (
            <button
              onClick={() => setShowAllComments(true)}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {t('comments.viewAll', { count: comments.length })}
            </button>
          )}
          {displayedComments.map((comment) => {
            const userId = comment.user_id ?? comment.userId ?? comment.user?.id ?? '';
            const username = comment.user?.username ?? 'unknown';
            const avatarUrl = comment.user?.avatar_url ?? comment.user?.avatarUrl;
            const createdAt = comment.created_at ?? comment.createdAt;

            return (
              <div key={comment.id} className="flex gap-2">
                <ClickableAvatar userId={userId} src={avatarUrl} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="bg-secondary/50 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2 mb-0.5">
                      <Link to={`/profile/${userId}`} className="font-medium text-xs hover:underline">
                        {username}
                      </Link>
                      {createdAt && (
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(createdAt), { addSuffix: true, locale: dateLocale })}
                        </span>
                      )}
                    </div>
                    <p className="text-sm">{comment.content}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <ClickableAvatar userId={profile?.id ?? ''} src={profile?.avatar_url} size="sm" showLink={false} />
        <div className="flex-1 flex gap-2">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value.slice(0, 200))}
            placeholder={t('comments.placeholder')}
            maxLength={200}
            aria-label={t('comments.placeholder')}
            className="flex-1 bg-secondary/50 rounded-lg px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <Button type="submit" size="sm" disabled={!newComment.trim() || addComment.isPending} className="rounded-button px-3">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}
