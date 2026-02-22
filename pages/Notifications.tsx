import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Layout } from '@/components/layout/Layout';
import { DoneCard } from '@/components/ui/DoneCard';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/contexts/AuthContext';
import { useNotifications } from '@/hooks/useNotifications';
import { 
  Heart, 
  MessageCircle, 
  UserPlus, 
  Trophy, 
  XCircle, 
  CheckCircle, 
  Users,
  Bell,
  Check,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getNotificationDestination } from '@/lib/notificationNavigation';

const notificationIcons: Record<string, React.ElementType> = {
  like: Heart,
  comment: MessageCircle,
  follow: UserPlus,
  challenge_approved: CheckCircle,
  challenge_rejected: XCircle,
  proof_approved: Trophy,
  proof_rejected: XCircle,
  new_participant: Users,
  voting_result: Trophy,
};

const notificationColors: Record<string, string> = {
  like: 'text-destructive bg-destructive/10',
  comment: 'text-primary bg-primary/10',
  follow: 'text-success bg-success/10',
  challenge_approved: 'text-success bg-success/10',
  challenge_rejected: 'text-destructive bg-destructive/10',
  proof_approved: 'text-success bg-success/10',
  proof_rejected: 'text-destructive bg-destructive/10',
  new_participant: 'text-primary bg-primary/10',
  voting_result: 'text-warning bg-warning/10',
};

const Notifications = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  // Fetch real notifications with realtime
  const { data: notifications, isLoading } = useNotifications();

  // Mark as read mutation
  const markAsRead = useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  // Mark all as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      if (!profile) return;
      
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', profile.id)
        .eq('is_read', false);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const handleNotificationClick = async (notification: any) => {
    // Mark as read
    if (!notification.is_read) {
      markAsRead.mutate(notification.id);
    }

    try {
      const to = await getNotificationDestination({
        notification_type: notification.notification_type,
        related_id: notification.related_id,
      });

      if (to) {
        // Add timestamp to force re-navigation even if same base path
        const separator = to.includes('?') ? '&' : '?';
        navigate(`${to}${separator}_t=${Date.now()}`);
      }
    } catch {
      // If anything goes wrong, keep the user on the notifications page.
    }
  };

  const unreadCount = notifications?.filter(n => !n.is_read).length || 0;

  if (isLoading) {
    return (
      <Layout>
        <div className="container max-w-2xl mx-auto px-4 flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container max-w-2xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold mb-1">{t('notifications.title')}</h1>
            <p className="text-muted-foreground text-sm">
              {unreadCount > 0 
                ? unreadCount === 1
                  ? t('notifications.unreadCount', { count: unreadCount })
                  : t('notifications.unreadCountPlural', { count: unreadCount })
                : t('notifications.allCaughtUp')
              }
            </p>
          </div>
          {unreadCount > 0 && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => markAllAsReadMutation.mutate()}
              disabled={markAllAsReadMutation.isPending}
              className="rounded-button gap-2"
            >
              <Check className="w-4 h-4" />
              {t('notifications.markAllRead')}
            </Button>
          )}
        </div>

        {!notifications || notifications.length === 0 ? (
          <DoneCard className="text-center py-12" hover={false}>
            <Bell className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg mb-2">{t('notifications.empty.title')}</h3>
            <p className="text-sm text-muted-foreground">
              {t('notifications.empty.description')}
            </p>
          </DoneCard>
        ) : (
          <div className="space-y-2">
            {notifications.map((notification) => {
              const Icon = notificationIcons[notification.notification_type] || Bell;
              const colorClass = notificationColors[notification.notification_type] || 'text-muted-foreground bg-muted';

              return (
                <DoneCard
                  key={notification.id}
                  className={cn(
                    'cursor-pointer transition-all',
                    !notification.is_read && 'border-l-4 border-l-primary'
                  )}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex items-start gap-4">
                    <div className={cn('p-2 rounded-full flex-shrink-0', colorClass)}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className={cn(
                            'font-medium text-sm',
                            !notification.is_read && 'font-semibold'
                          )}>
                            {notification.title}
                          </h4>
                          <p className="text-sm text-muted-foreground mt-0.5">
                            {notification.message}
                          </p>
                        </div>
                        {!notification.is_read && (
                          <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1.5" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                </DoneCard>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Notifications;
