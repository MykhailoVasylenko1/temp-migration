import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface ClickableUsernameProps {
  userId: string;
  fullName: string;
  username: string;
  className?: string;
  showLink?: boolean;
}

export function ClickableUsername({ 
  userId, 
  fullName, 
  username, 
  className,
  showLink = true 
}: ClickableUsernameProps) {
  const navigate = useNavigate();
  const { profile } = useAuth();

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Force navigation even if already on a profile page
    const target = profile?.id === userId ? '/profile' : `/profile/${userId}`;
    navigate(target);
  };

  const content = (
    <div className={cn('flex items-center gap-2', className)}>
      <span className={cn(
        'font-semibold text-sm',
        showLink && 'hover:underline'
      )}>
        {fullName}
      </span>
      <span className="text-muted-foreground text-xs hidden sm:inline">@{username}</span>
    </div>
  );

  if (!showLink) {
    return content;
  }

  return (
    <button 
      type="button"
      onClick={handleClick}
      className="hover:opacity-80 transition-opacity text-left"
    >
      {content}
    </button>
  );
}
