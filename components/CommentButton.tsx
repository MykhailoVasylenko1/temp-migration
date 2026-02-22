import { cn } from '@/lib/utils';
import { MessageCircle } from 'lucide-react';

interface CommentButtonProps {
  commentsCount: number;
  onClick?: () => void;
  size?: 'sm' | 'md';
}

export function CommentButton({ commentsCount, onClick, size = 'md' }: CommentButtonProps) {
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const textSize = size === 'sm' ? 'text-xs' : 'text-sm';

  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-1.5 transition-colors text-muted-foreground hover:text-foreground',
        textSize
      )}
    >
      <MessageCircle className={iconSize} />
      <span className="font-medium">{commentsCount}</span>
    </button>
  );
}
