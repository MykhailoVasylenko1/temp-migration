import { useTranslation } from 'react-i18next';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { AlertTriangle, Clock } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { uk, enUS } from 'date-fns/locale';

interface EarlyProofWarningDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  windowDayStart: Date;
  deadline: Date;
}

export function EarlyProofWarningDialog({
  open,
  onOpenChange,
  onConfirm,
  windowDayStart,
  deadline,
}: EarlyProofWarningDialogProps) {
  const { t, i18n } = useTranslation();
  const dateLocale = i18n.language === 'uk' ? uk : enUS;
  const timeUntilWindowDay = formatDistanceToNow(windowDayStart, { addSuffix: false, locale: dateLocale });
  
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-full bg-warning/10">
              <AlertTriangle className="w-6 h-6 text-warning" />
            </div>
            <AlertDialogTitle className="text-lg">{t('earlyProof.title')}</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="space-y-3">
            <p>
              {t('earlyProof.timeRemaining', { time: timeUntilWindowDay })}
            </p>
            
            <div className="bg-muted/50 rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">{t('earlyProof.windowDayStarts')}:</span>
                <span className="font-medium text-foreground">{format(windowDayStart, 'MMM d, h:mm a')}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">{t('earlyProof.deadline')}:</span>
                <span className="font-medium text-foreground">{format(deadline, 'MMM d, h:mm a')}</span>
              </div>
            </div>
            
            <p className="text-xs text-muted-foreground">
              {t('earlyProof.hint')}
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('earlyProof.keepGoing')}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-warning text-warning-foreground hover:bg-warning/90">
            {t('earlyProof.submitAnyway')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
