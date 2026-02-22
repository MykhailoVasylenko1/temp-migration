import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

type ThreadType = 'created' | 'committed';

interface ThreadStatusBadgeProps {
  threadType: ThreadType;
  challengeStatus: string;
  progressStatus?: string;
  className?: string;
}

function getStatusInfo(
  threadType: ThreadType,
  challengeStatus: string,
  progressStatus?: string
): { labelKey: string; className: string } {
  if (threadType === 'created') {
    switch (challengeStatus) {
      case 'pending':
        return { labelKey: 'threadStatus.voting', className: 'bg-warning/10 text-warning' };
      case 'active':
        return { labelKey: 'threadStatus.approved', className: 'bg-success/10 text-success' };
      case 'rejected':
        return { labelKey: 'threadStatus.rejected', className: 'bg-destructive/10 text-destructive' };
      case 'completed':
        return { labelKey: 'threadStatus.completed', className: 'bg-success/10 text-success' };
      default:
        return { labelKey: 'threadStatus.unknown', className: 'bg-muted text-muted-foreground' };
    }
  } else {
    switch (progressStatus) {
      case 'started':
        return { labelKey: 'threadStatus.inProgress', className: 'bg-primary/10 text-primary' };
      case 'pending_review':
        return { labelKey: 'threadStatus.voting', className: 'bg-warning/10 text-warning' };
      case 'succeeded':
        return { labelKey: 'threadStatus.completed', className: 'bg-success/10 text-success' };
      case 'failed':
        return { labelKey: 'threadStatus.failed', className: 'bg-destructive/10 text-destructive' };
      default:
        return { labelKey: 'threadStatus.unknown', className: 'bg-muted text-muted-foreground' };
    }
  }
}

export function ThreadStatusBadge({
  threadType,
  challengeStatus,
  progressStatus,
  className,
}: ThreadStatusBadgeProps) {
  const { t } = useTranslation();
  const { labelKey, className: statusClass } = getStatusInfo(threadType, challengeStatus, progressStatus);
  
  const typeLabel = t(threadType === 'created' ? 'threadStatus.created' : 'threadStatus.committed');

  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      <span className="text-xs text-muted-foreground">{typeLabel} •</span>
      <span
        className={cn(
          'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
          statusClass
        )}
      >
        {t(labelKey)}
      </span>
    </div>
  );
}
