import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { useAuthPrompt } from '@/contexts/AuthPromptContext';
import { useNotifications } from '@/hooks/useNotifications';
import { useSearch } from '@/hooks/useSearch';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';
import {
  Search,
  Bell,
  Settings,
  Plus,
  HelpCircle,
  Home,
  User,
  X,
  Target,
  LogIn,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { getNotificationDestination } from '@/lib/notificationNavigation';
import { formatDistanceToNow } from 'date-fns';
import { uk, enUS } from 'date-fns/locale';

interface NavbarProps {
  onCreateClick: () => void;
}

export function Navbar({ onCreateClick }: NavbarProps) {
  const { t, i18n } = useTranslation();
  const dateLocale = i18n.language === 'uk' ? uk : enUS;
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, user } = useAuth();
  const { requireAuth } = useAuthPrompt();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Fetch real notifications with realtime
  const { data: notifications } = useNotifications();
  
  // Search functionality
  const { data: searchResults } = useSearch(searchQuery);

  // Mark all as read mutation
  const markAllAsRead = useMutation({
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

  // Mark all as read when opening the popover
  useEffect(() => {
    if (notificationsOpen && profile) {
      const unreadExists = notifications?.some((n: any) => !n.is_read);
      if (unreadExists) {
        markAllAsRead.mutate();
      }
    }
  }, [notificationsOpen]);

  const unreadCount = notifications?.filter((n: any) => !n.is_read).length || 0;

  const navItems = [
    { path: '/', label: t('nav.feed'), icon: Home },
    { path: '/profile', label: t('nav.myProfile'), icon: User },
    { path: '/faq', label: t('nav.faq'), icon: HelpCircle },
  ];

  const handleSearchResultClick = (result: any) => {
    setSearchQuery('');
    setMobileSearchOpen(false);
    if (result.type === 'user') {
      navigate(`/profile/${result.id}`);
    } else {
      navigate(`/?challenge=${result.id}`);
    }
  };

  const peopleResults = searchResults?.filter(r => r.type === 'user') || [];
  const challengeResults = searchResults?.filter(r => r.type === 'challenge') || [];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-card border-b border-border shadow-sm">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 flex-shrink-0">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-lg">D</span>
          </div>
          <span className="font-bold text-xl hidden sm:block">Done</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-button text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                )}
              >
                <Icon className="w-4 h-4" />
                <span className="whitespace-nowrap">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Desktop Search */}
        <div className="flex-1 max-w-md hidden lg:block relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('nav.search.placeholder')}
              className="w-full bg-secondary rounded-button pl-10 pr-4 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          
          {/* Search Results Dropdown */}
          {searchQuery.length >= 2 && searchResults && searchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-lg shadow-lg overflow-hidden z-50">
              {peopleResults.length > 0 && (
                <div>
                  <div className="px-3 py-2 bg-secondary/50 text-xs font-semibold text-muted-foreground flex items-center justify-between">
                    <span>{t('nav.search.people')}</span>
                    {peopleResults.length >= 3 && (
                      <button className="text-primary hover:underline">{t('common.seeAll')}</button>
                    )}
                  </div>
                  {peopleResults.slice(0, 3).map((result) => (
                    <button
                      key={result.id}
                      onClick={() => handleSearchResultClick(result)}
                      className="w-full flex items-center gap-3 p-3 hover:bg-secondary/50 transition-colors text-left"
                    >
                      <Avatar src={result.avatarUrl} size="sm" />
                      <div>
                        <p className="font-medium text-sm">{result.title}</p>
                        <p className="text-xs text-muted-foreground">{result.subtitle}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              
              {challengeResults.length > 0 && (
                <div>
                  <div className="px-3 py-2 bg-secondary/50 text-xs font-semibold text-muted-foreground flex items-center justify-between">
                    <span>{t('nav.search.challenges')}</span>
                    {challengeResults.length >= 3 && (
                      <button className="text-primary hover:underline">{t('common.seeAll')}</button>
                    )}
                  </div>
                  {challengeResults.slice(0, 3).map((result) => (
                    <button
                      key={result.id}
                      onClick={() => handleSearchResultClick(result)}
                      className="w-full flex items-center gap-3 p-3 hover:bg-secondary/50 transition-colors text-left"
                    >
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Target className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{result.title}</p>
                        <p className="text-xs text-muted-foreground">{result.subtitle}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Create Button - hidden on mobile since it's in MobileNav */}
          <Button 
            onClick={() => {
              if (!requireAuth('create a challenge')) return;
              onCreateClick();
            }} 
            className="rounded-button gap-2 hidden md:flex"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">{t('common.create')}</span>
          </Button>

          {/* Mobile Search Toggle */}
          <Button 
            variant="ghost" 
            size="icon" 
            className="lg:hidden rounded-button"
            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
          >
            {mobileSearchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </Button>

          {/* Notifications - only for authenticated users */}
          {user && (
            <Popover open={notificationsOpen} onOpenChange={setNotificationsOpen}>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-button relative">
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-destructive text-destructive-foreground text-xs font-bold rounded-full flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-0">
              <div className="p-3 border-b border-border flex items-center justify-between">
                <h3 className="font-semibold">{t('nav.notifications.title')}</h3>
                <Link
                  to="/notifications"
                  className="text-xs text-primary hover:underline"
                  onClick={() => setNotificationsOpen(false)}
                >
                  {t('nav.notifications.viewAll')}
                </Link>
              </div>
              <div className="max-h-96 overflow-auto">
                {!notifications || notifications.length === 0 ? (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    {t('nav.notifications.empty')}
                  </div>
                ) : (
                  notifications.slice(0, 5).map((notification: any) => {
                    const handleNotificationItemClick = async () => {
                      setNotificationsOpen(false);

                      try {
                        const to = await getNotificationDestination({
                          notification_type: notification.notification_type,
                          related_id: notification.related_id,
                        });

                        if (to) {
                          // Add timestamp to force re-navigation even if same base path
                          const separator = to.includes('?') ? '&' : '?';
                          navigate(`${to}${separator}_t=${Date.now()}`);
                        } else {
                          navigate('/notifications');
                        }
                      } catch {
                        navigate('/notifications');
                      }
                    };

                    return (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={handleNotificationItemClick}
                        className={cn(
                          'block w-full text-left p-3 border-b border-border last:border-0 hover:bg-secondary/50 transition-colors cursor-pointer',
                          !notification.is_read && 'bg-secondary/30'
                        )}
                      >
                        <p className="text-sm font-medium">{notification.title}</p>
                        <p className="text-sm text-muted-foreground">{notification.message}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(notification.created_at), {
                            addSuffix: true, locale: dateLocale,
                          })}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
              {notifications && notifications.length > 5 && (
                <div className="p-2 border-t border-border">
                  <Link
                    to="/notifications"
                    onClick={() => setNotificationsOpen(false)}
                    className="block text-center text-sm text-primary hover:underline py-2"
                  >
                    {t('nav.notifications.seeAll', { count: notifications.length })}
                  </Link>
                </div>
              )}
            </PopoverContent>
          </Popover>
          )}

          {/* Profile Menu for authenticated users / Sign In for anonymous */}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full hidden md:flex">
                  <Avatar src={profile?.avatar_url || undefined} size="sm" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="p-2">
                  <p className="font-medium text-sm">{profile?.full_name || 'User'}</p>
                  <p className="text-xs text-muted-foreground">@{profile?.username || 'user'}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="flex items-center gap-2 cursor-pointer">
                    <User className="w-4 h-4" />
                    <span>{t('nav.myProfile')}</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/settings" className="flex items-center gap-2 cursor-pointer">
                    <Settings className="w-4 h-4" />
                    <span>{t('nav.settings')}</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/faq" className="flex items-center gap-2 cursor-pointer">
                    <HelpCircle className="w-4 h-4" />
                    <span>{t('nav.faq')}</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link to="/auth" className="hidden md:flex">
              <Button variant="outline" className="rounded-button gap-2">
                <LogIn className="w-4 h-4" />
                <span>{t('nav.signIn')}</span>
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="lg:hidden border-t border-border bg-card px-4 py-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('nav.search.placeholder')}
              className="pl-10"
              autoFocus
            />
          </div>
          
          {/* Mobile Search Results */}
          {searchQuery.length >= 2 && searchResults && searchResults.length > 0 && (
            <div className="mt-2 bg-card border border-border rounded-lg overflow-hidden">
              {peopleResults.length > 0 && (
                <div>
                  <div className="px-3 py-2 bg-secondary/50 text-xs font-semibold text-muted-foreground">
                    {t('nav.search.people')}
                  </div>
                  {peopleResults.slice(0, 3).map((result) => (
                    <button
                      key={result.id}
                      onClick={() => handleSearchResultClick(result)}
                      className="w-full flex items-center gap-3 p-3 hover:bg-secondary/50 transition-colors text-left"
                    >
                      <Avatar src={result.avatarUrl} size="sm" />
                      <div>
                        <p className="font-medium text-sm">{result.title}</p>
                        <p className="text-xs text-muted-foreground">{result.subtitle}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              
              {challengeResults.length > 0 && (
                <div>
                  <div className="px-3 py-2 bg-secondary/50 text-xs font-semibold text-muted-foreground">
                    {t('nav.search.challenges')}
                  </div>
                  {challengeResults.slice(0, 3).map((result) => (
                    <button
                      key={result.id}
                      onClick={() => handleSearchResultClick(result)}
                      className="w-full flex items-center gap-3 p-3 hover:bg-secondary/50 transition-colors text-left"
                    >
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Target className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{result.title}</p>
                        <p className="text-xs text-muted-foreground">{result.subtitle}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
