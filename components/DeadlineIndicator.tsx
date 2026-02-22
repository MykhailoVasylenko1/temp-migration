import { Clock, AlertCircle, Send } from 'lucide-react';
import { differenceInHours, differenceInDays, differenceInMinutes } from 'date-fns';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

interface DeadlineIndicatorProps {
  deadline: Date | string;
  className?: string;
  compact?: boolean;
}

export function DeadlineIndicator({ deadline, className, compact = false }: DeadlineIndicatorProps) {
  const { t } = useTranslation();
  const deadlineDate = typeof deadline === 'string' ? new Date(deadline) : deadline;
  const now = new Date();
  
  const windowDayStart = new Date(deadlineDate);
  windowDayStart.setHours(windowDayStart.getHours() - 24);
  
  const hoursUntilDeadline = differenceInHours(deadlineDate, now);
  const minutesUntilDeadline = differenceInMinutes(deadlineDate, now);
  const hoursUntilWindowDay = differenceInHours(windowDayStart, now);
  const daysUntilDeadline = differenceInDays(deadlineDate, now);
  
  if (minutesUntilDeadline <= 0) {
    return (
      <div className={cn(
        "flex items-center gap-1.5 text-destructive",
        compact ? "text-xs" : "text-sm",
        className
      )}>
        <AlertCircle className={cn(compact ? "w-3 h-3" : "w-4 h-4")} />
        <span className="font-medium">
          {compact ? t('deadline.failed') : t('deadline.timeExpired')}
        </span>
      </div>
    );
  }
  
  if (hoursUntilDeadline <= 24) {
    const timeLeft = hoursUntilDeadline > 0 
      ? `${hoursUntilDeadline}h ${minutesUntilDeadline % 60}m`
      : `${minutesUntilDeadline}m`;
    
    return (
      <div className={cn(
        "flex items-center gap-1.5 text-primary",
        compact ? "text-xs" : "text-sm",
        className
      )}>
        <Send className={cn(compact ? "w-3 h-3" : "w-4 h-4")} />
        <span className="font-medium">
          {compact ? (
            `${timeLeft} ${t('deadline.toSubmit')}`
          ) : (
            <>{t('deadline.windowDay')} {timeLeft} {t('deadline.leftToSubmitProof')}</>
          )}
        </span>
      </div>
    );
  }
  
  if (hoursUntilWindowDay <= 72) {
    return (
      <div className={cn(
        "flex items-center gap-1.5 text-warning",
        compact ? "text-xs" : "text-sm",
        className
      )}>
        <Clock className={cn(compact ? "w-3 h-3" : "w-4 h-4")} />
        <span>
          {compact ? (
            t('deadline.daysHoursLeft', { days: daysUntilDeadline, hours: hoursUntilDeadline % 24 })
          ) : (
            t('deadline.daysHoursLeft', { days: daysUntilDeadline, hours: hoursUntilDeadline % 24 })
          )}
        </span>
      </div>
    );
  }
  
  return (
    <div className={cn(
      "flex items-center gap-1.5 text-muted-foreground",
      compact ? "text-xs" : "text-sm",
      className
    )}>
      <Clock className={cn(compact ? "w-3 h-3" : "w-4 h-4")} />
      <span>
        {t('deadline.daysLeft', { days: daysUntilDeadline })}
      </span>
    </div>
  );
}
