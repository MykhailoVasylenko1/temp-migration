import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { ChallengeStatus, ProgressStatus } from '@/types';

interface StatusBadgeProps {
  status: ChallengeStatus | ProgressStatus;
  className?: string;
}

const statusConfig: Record<string, { labelKey: string; className: string }> = {
  pending: {
    labelKey: 'statusBadge.voting',
    className: 'bg-warning/10 text-warning',
  },
  active: {
    labelKey: 'statusBadge.active',
    className: 'bg-success/10 text-success',
  },
  rejected: {
    labelKey: 'statusBadge.rejected',
    className: 'bg-destructive/10 text-destructive',
  },
  completed: {
    labelKey: 'statusBadge.completed',
    className: 'bg-success/10 text-success',
  },
  started: {
    labelKey: 'statusBadge.inProgress',
    className: 'bg-primary/10 text-primary',
  },
  pending_review: {
    labelKey: 'statusBadge.pendingReview',
    className: 'bg-warning/10 text-warning',
  },
  succeeded: {
    labelKey: 'statusBadge.succeeded',
    className: 'bg-success/10 text-success',
  },
  failed: {
    labelKey: 'statusBadge.failed',
    className: 'bg-destructive/10 text-destructive',
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const { t } = useTranslation();
  const config = statusConfig[status] || statusConfig.pending;

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
        config.className,
        className
      )}
    >
      {t(config.labelKey)}
    </span>
  );
}
