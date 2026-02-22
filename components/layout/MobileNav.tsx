import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, User, Plus, LogIn } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useAuthPrompt } from '@/contexts/AuthPromptContext';

interface MobileNavProps {
  onCreateClick: () => void;
}

export function MobileNav({ onCreateClick }: MobileNavProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const { user } = useAuth();
  const { requireAuth } = useAuthPrompt();

  const handleCreateClick = () => {
    if (!requireAuth('create a challenge')) return;
    onCreateClick();
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border md:hidden">
      <div className="flex items-center justify-around h-16 px-4">
        {/* Feed */}
        <Link
          to="/"
          className={cn(
            'flex flex-col items-center gap-1 py-2 px-6 rounded-lg transition-colors',
            location.pathname === '/'
              ? 'text-foreground'
              : 'text-muted-foreground'
          )}
        >
          <Home className="w-6 h-6" />
          <span className="text-xs font-medium">{t('mobileNav.feed')}</span>
        </Link>

        {/* Create Button */}
        <button
          onClick={handleCreateClick}
          className="flex items-center justify-center w-14 h-14 -mt-6 bg-primary text-primary-foreground rounded-full shadow-lg hover:opacity-90 transition-opacity"
        >
          <Plus className="w-7 h-7" />
        </button>

        {/* Profile or Sign In */}
        {user ? (
          <Link
            to="/profile"
            className={cn(
              'flex flex-col items-center gap-1 py-2 px-6 rounded-lg transition-colors',
              location.pathname === '/profile' || location.pathname.startsWith('/profile/')
                ? 'text-foreground'
                : 'text-muted-foreground'
            )}
          >
            <User className="w-6 h-6" />
            <span className="text-xs font-medium">{t('mobileNav.profile')}</span>
          </Link>
        ) : (
          <Link
            to="/auth"
            className="flex flex-col items-center gap-1 py-2 px-6 rounded-lg transition-colors text-primary"
          >
            <LogIn className="w-6 h-6" />
            <span className="text-xs font-medium">{t('mobileNav.signIn')}</span>
          </Link>
        )}
      </div>
    </nav>
  );
}
