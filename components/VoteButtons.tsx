import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { ThumbsUp, ThumbsDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuthPrompt } from '@/contexts/AuthPromptContext';

interface VoteButtonsProps {
  votesUp: number;
  votesDown: number;
  myVote?: boolean | null;
  onVote?: (verdict: boolean) => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  prominent?: boolean;
  showResultsOnly?: boolean;
}

export function VoteButtons({
  votesUp,
  votesDown,
  myVote,
  onVote,
  disabled = false,
  size = 'md',
  prominent = false,
  showResultsOnly = false,
}: VoteButtonsProps) {
  const { t } = useTranslation();
  const { requireAuth } = useAuthPrompt();
  const [localVote, setLocalVote] = useState<boolean | null>(myVote ?? null);
  const [localVotesUp, setLocalVotesUp] = useState(votesUp);
  const [localVotesDown, setLocalVotesDown] = useState(votesDown);

  useEffect(() => {
    setLocalVote(myVote ?? null);
  }, [myVote]);

  useEffect(() => {
    setLocalVotesUp(votesUp);
    setLocalVotesDown(votesDown);
  }, [votesUp, votesDown]);

  const handleVote = (verdict: boolean) => {
    if (disabled) return;
    if (!requireAuth('vote on this')) return;

    if (localVote === verdict) {
      setLocalVote(null);
      if (verdict) setLocalVotesUp((v) => v - 1);
      else setLocalVotesDown((v) => v - 1);
    } else {
      if (localVote !== null) {
        if (localVote) setLocalVotesUp((v) => v - 1);
        else setLocalVotesDown((v) => v - 1);
      }
      setLocalVote(verdict);
      if (verdict) setLocalVotesUp((v) => v + 1);
      else setLocalVotesDown((v) => v + 1);
    }

    onVote?.(verdict);
  };

  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';
  const textSize = size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-base font-semibold' : 'text-sm';

  if (showResultsOnly) {
    return (
      <div className="flex items-center gap-4 bg-muted/50 rounded-button px-4 py-2">
        <div className="flex items-center gap-2 text-success">
          <ThumbsUp className={cn(iconSize, 'fill-current')} />
          <span className="font-semibold">{votesUp}</span>
        </div>
        <div className="text-muted-foreground">|</div>
        <div className="flex items-center gap-2 text-destructive">
          <ThumbsDown className={cn(iconSize, 'fill-current')} />
          <span className="font-semibold">{votesDown}</span>
        </div>
        <span className="text-xs text-muted-foreground ml-2">{t('voteButtons.votingEnded')}</span>
      </div>
    );
  }

  if (prominent) {
    return (
      <div className="flex items-center gap-2">
        <button
          onClick={() => handleVote(true)}
          disabled={disabled}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-button transition-all font-medium',
            localVote === true
              ? 'bg-success text-success-foreground shadow-sm'
              : 'bg-success/10 text-success hover:bg-success/20',
            disabled && 'cursor-not-allowed opacity-50'
          )}
        >
          <ThumbsUp className={cn(iconSize, localVote === true && 'fill-current')} />
          <span>{localVotesUp}</span>
        </button>

        <button
          onClick={() => handleVote(false)}
          disabled={disabled}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-button transition-all font-medium',
            localVote === false
              ? 'bg-destructive text-destructive-foreground shadow-sm'
              : 'bg-destructive/10 text-destructive hover:bg-destructive/20',
            disabled && 'cursor-not-allowed opacity-50'
          )}
        >
          <ThumbsDown className={cn(iconSize, localVote === false && 'fill-current')} />
          <span>{localVotesDown}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={() => handleVote(true)}
        disabled={disabled}
        className={cn(
          'flex items-center gap-1.5 transition-colors',
          textSize,
          localVote === true ? 'text-success' : 'text-muted-foreground hover:text-success',
          disabled && 'cursor-not-allowed opacity-50'
        )}
      >
        <ThumbsUp className={cn(iconSize, localVote === true && 'fill-current')} />
        <span className="font-medium">{localVotesUp}</span>
      </button>

      <button
        onClick={() => handleVote(false)}
        disabled={disabled}
        className={cn(
          'flex items-center gap-1.5 transition-colors',
          textSize,
          localVote === false ? 'text-destructive' : 'text-muted-foreground hover:text-destructive',
          disabled && 'cursor-not-allowed opacity-50'
        )}
      >
        <ThumbsDown className={cn(iconSize, localVote === false && 'fill-current')} />
        <span className="font-medium">{localVotesDown}</span>
      </button>
    </div>
  );
}
