import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/ui/button';
import { useFollowers, useFollowing, useFollowUser, useIsFollowing } from '@/hooks/useProfile';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, Search, Trophy } from 'lucide-react';
import { toast } from 'sonner';

interface FollowersModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileId: string;
  initialTab?: 'followers' | 'following';
}

export function FollowersModal({
  open,
  onOpenChange,
  profileId,
  initialTab = 'followers',
}: FollowersModalProps) {
  const navigate = useNavigate();
  const { profile: authProfile } = useAuth();
  const [tab, setTab] = useState(initialTab);
  const [followersSearch, setFollowersSearch] = useState('');
  const [followingSearch, setFollowingSearch] = useState('');

  const { data: followers, isLoading: followersLoading } = useFollowers(profileId);
  const { data: following, isLoading: followingLoading } = useFollowing(profileId);
  const followUser = useFollowUser();

  // Filter followers based on search
  const filteredFollowers = useMemo(() => {
    if (!followers) return [];
    if (!followersSearch.trim()) return followers;
    const search = followersSearch.toLowerCase();
    return followers.filter((f: any) => 
      f.follower?.full_name?.toLowerCase().includes(search) ||
      f.follower?.username?.toLowerCase().includes(search)
    );
  }, [followers, followersSearch]);

  // Filter following based on search
  const filteredFollowing = useMemo(() => {
    if (!following) return [];
    if (!followingSearch.trim()) return following;
    const search = followingSearch.toLowerCase();
    return following.filter((f: any) => 
      f.following?.full_name?.toLowerCase().includes(search) ||
      f.following?.username?.toLowerCase().includes(search)
    );
  }, [following, followingSearch]);

  const handleUserClick = (userId: string) => {
    onOpenChange(false);
    navigate(`/profile/${userId}`);
  };

  const handleFollow = async (targetProfileId: string, isCurrentlyFollowing: boolean) => {
    try {
      await followUser.mutateAsync({ targetProfileId, isFollowing: isCurrentlyFollowing });
      toast.success(isCurrentlyFollowing ? 'Unfollowed' : 'Followed!');
    } catch (error) {
      toast.error('Failed to update follow status');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Connections</DialogTitle>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="flex-1 flex flex-col min-h-0">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="followers">
              Followers {followers?.length ? `(${followers.length})` : ''}
            </TabsTrigger>
            <TabsTrigger value="following">
              Following {following?.length ? `(${following.length})` : ''}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="followers" className="flex-1 overflow-y-auto mt-4 space-y-3">
            {/* Search within followers */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search followers..."
                value={followersSearch}
                onChange={(e) => setFollowersSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            {followersLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : !filteredFollowers || filteredFollowers.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                {followersSearch ? 'No matching followers' : 'No followers yet'}
              </p>
            ) : (
              <div className="space-y-3">
                {filteredFollowers.map((f: any) => (
                  <UserRow
                    key={f.id}
                    user={f.follower}
                    onUserClick={handleUserClick}
                    onFollow={handleFollow}
                    currentUserId={authProfile?.id}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="following" className="flex-1 overflow-y-auto mt-4 space-y-3">
            {/* Search within following */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search following..."
                value={followingSearch}
                onChange={(e) => setFollowingSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            {followingLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : !filteredFollowing || filteredFollowing.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                {followingSearch ? 'No matching users' : 'Not following anyone yet'}
              </p>
            ) : (
              <div className="space-y-3">
                {filteredFollowing.map((f: any) => (
                  <UserRow
                    key={f.id}
                    user={f.following}
                    onUserClick={handleUserClick}
                    onFollow={handleFollow}
                    currentUserId={authProfile?.id}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

interface UserRowProps {
  user: {
    id: string;
    username: string;
    full_name: string;
    avatar_url?: string | null;
    karma?: number;
    bio?: string | null;
  };
  onUserClick: (userId: string) => void;
  onFollow: (targetProfileId: string, isFollowing: boolean) => void;
  currentUserId?: string;
}

function UserRow({ user, onUserClick, onFollow, currentUserId }: UserRowProps) {
  const { data: isFollowing, isLoading } = useIsFollowing(user.id);
  const isOwnProfile = currentUserId === user.id;

  return (
    <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors">
      <button
        onClick={() => onUserClick(user.id)}
        className="flex items-center gap-3 flex-1 min-w-0 text-left"
      >
        <Avatar src={user.avatar_url || undefined} alt={user.full_name} size="md" />
        <div className="flex-1 min-w-0">
          <p className="font-medium truncate">{user.full_name}</p>
          <p className="text-sm text-muted-foreground truncate">@{user.username}</p>
        </div>
        {user.karma !== undefined && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Trophy className="w-3.5 h-3.5 text-warning" />
            <span>{user.karma}</span>
          </div>
        )}
      </button>
      {!isOwnProfile && (
        <Button
          size="sm"
          variant={isFollowing ? 'outline' : 'default'}
          onClick={() => onFollow(user.id, isFollowing || false)}
          disabled={isLoading}
          className="rounded-button"
        >
          {isFollowing ? 'Unfollow' : 'Follow'}
        </Button>
      )}
    </div>
  );
}
