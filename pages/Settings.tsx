import { Layout } from '@/components/layout/Layout';
import { DoneCard } from '@/components/ui/DoneCard';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Avatar } from '@/components/Avatar';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import SecuritySettings from '@/components/SecuritySettings';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { LogOut, Trash2, Mail, Bell, Shield, Edit, Camera, Loader2, Globe, Lock } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useState, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { getSafeErrorMessage, logError } from '@/lib/errorHandler';
import { usePushNotifications } from '@/hooks/usePushNotifications';

const Settings = () => {
  const { t } = useTranslation();
  const { profile, user, signOut, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [editFullName, setEditFullName] = useState(profile?.full_name || '');
  const [editUsername, setEditUsername] = useState(profile?.username || '');
  const [editBio, setEditBio] = useState(profile?.bio || '');
  const [previewAvatarUrl, setPreviewAvatarUrl] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isSubscribed, isLoading: isPushLoading, isSupported: isPushSupported, toggle: togglePush } = usePushNotifications();

  const handleLogout = async () => {
    await signOut();
    toast.success(t('settingsPage.logOutSuccess'));
    navigate('/auth');
  };

  const handleDeleteAccount = () => {
    toast.error(t('settingsPage.deleteAccountWarning'));
  };

  const handleOpenEdit = () => {
    setEditFullName(profile?.full_name || '');
    setEditUsername(profile?.username || '');
    setEditBio(profile?.bio || '');
    setPreviewAvatarUrl(null);
    setAvatarFile(null);
    setIsEditOpen(true);
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setAvatarFile(file);
    setPreviewAvatarUrl(URL.createObjectURL(file));
  };

  const uploadAvatar = async (): Promise<string | null> => {
    if (!avatarFile || !user) return null;

    setIsUploadingAvatar(true);
    try {
      const fileExt = avatarFile.name.split('.').pop();
      const fileName = `${user.id}/avatar.${fileExt}`;

      // Upload file to storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, avatarFile, { upsert: true });

      if (uploadError) {
        logError('Settings:uploadAvatar', uploadError);
        throw uploadError;
      }

      // Create a signed URL for authenticated access (expires in 1 year)
      const { data: signedData, error: signedError } = await supabase.storage
        .from('avatars')
        .createSignedUrl(fileName, 60 * 60 * 24 * 365);

      if (signedError || !signedData?.signedUrl) {
        logError('Settings:createSignedUrl', signedError);
        // Fallback to public URL if signed URL fails
        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(fileName);
        return publicUrl;
      }

      return signedData.signedUrl;
    } catch (error) {
      logError('Settings:uploadAvatarFailed', error);
      toast.error(getSafeErrorMessage(error));
      return null;
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!profile) return;
    
    if (!editFullName.trim() || !editUsername.trim()) {
      toast.error(t('editProfileModal.error.required'));
      return;
    }

    if (editUsername.length < 3) {
      toast.error(t('editProfileModal.error.usernameLength'));
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Upload avatar if a new one was selected
      let newAvatarUrl = profile.avatar_url;
      if (avatarFile) {
        const uploadedUrl = await uploadAvatar();
        if (uploadedUrl) {
          newAvatarUrl = uploadedUrl;
        }
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: editFullName.trim(),
          username: editUsername.trim().toLowerCase(),
          bio: editBio.trim() || null,
          avatar_url: newAvatarUrl,
        })
        .eq('id', profile.id);

      if (error) {
        logError('Settings:saveProfile', error);
        toast.error(getSafeErrorMessage(error));
        return;
      }

      await refreshProfile();
      toast.success(t('editProfileModal.success'));
      setIsEditOpen(false);
      setAvatarFile(null);
      setPreviewAvatarUrl(null);
    } catch (error) {
      logError('Settings:saveProfileFailed', error);
      toast.error(getSafeErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="container max-w-2xl mx-auto px-4">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-1">{t('settingsPage.title')}</h1>
          <p className="text-muted-foreground text-sm">{t('settingsPage.subtitle')}</p>
        </div>

        {/* Account Section */}
        <DoneCard className="mb-4" hover={false}>
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <Shield className="w-4 h-4" />
            {t('settingsPage.account')}
          </h2>
          <div className="flex items-center gap-4 p-3 bg-secondary/50 rounded-button">
            <Avatar src={profile?.avatar_url || undefined} size="lg" />
            <div className="flex-1">
              <p className="font-medium">{profile?.full_name || 'User'}</p>
              <p className="text-sm text-muted-foreground">@{profile?.username || 'user'}</p>
            </div>
            <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="rounded-button gap-2" onClick={handleOpenEdit}>
                  <Edit className="w-4 h-4" />
                  {t('settingsPage.editProfile')}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>{t('editProfileModal.title')}</DialogTitle>
                </DialogHeader>
                
                <div className="space-y-4">
                  {/* Avatar Upload */}
                  <div className="flex flex-col items-center gap-3">
                    <div className="relative">
                      <Avatar 
                        src={previewAvatarUrl || profile?.avatar_url || undefined} 
                        size="xl" 
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute bottom-0 right-0 p-2 bg-primary text-primary-foreground rounded-full shadow-md hover:bg-primary/90 transition-colors"
                        disabled={isUploadingAvatar}
                      >
                        {isUploadingAvatar ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Camera className="w-4 h-4" />
                        )}
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarSelect}
                        className="hidden"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t('editProfileModal.avatarHint')}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-fullname">{t('editProfileModal.fullName')}</Label>
                    <Input
                      id="edit-fullname"
                      value={editFullName}
                      onChange={(e) => setEditFullName(e.target.value)}
                      placeholder={t('editProfileModal.fullNamePlaceholder')}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="edit-username">{t('editProfileModal.username')}</Label>
                    <Input
                      id="edit-username"
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                      placeholder={t('editProfileModal.usernamePlaceholder')}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="edit-bio">{t('editProfileModal.bio')}</Label>
                    <Textarea
                      id="edit-bio"
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      placeholder={t('editProfileModal.bioPlaceholder')}
                      rows={3}
                    />
                  </div>
                  
                  <div className="flex gap-3 pt-2">
                    <Button 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => setIsEditOpen(false)}
                    >
                      {t('editProfileModal.cancel')}
                    </Button>
                    <Button 
                      className="flex-1"
                      onClick={handleSaveProfile}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          {t('editProfileModal.saving')}
                        </>
                      ) : (
                        t('editProfileModal.save')
                      )}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </DoneCard>

        {/* Language Section */}
        <DoneCard className="mb-4" hover={false}>
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <Globe className="w-4 h-4" />
            {t('settingsPage.language')}
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="flex flex-col gap-1">
                <span>{t('settingsPage.language')}</span>
                <span className="text-xs text-muted-foreground font-normal">
                  {t('settingsPage.languageDesc')}
                </span>
              </Label>
              <div className="w-40">
                <LanguageSwitcher />
              </div>
            </div>
          </div>
        </DoneCard>

        {/* Security Section */}
        <DoneCard className="mb-4" hover={false}>
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <Lock className="w-4 h-4" />
            {t('settingsPage.security')}
          </h2>
          <SecuritySettings />
        </DoneCard>

        {/* Notifications Section */}
        <DoneCard className="mb-4" hover={false}>
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <Bell className="w-4 h-4" />
            {t('settingsPage.notifications')}
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="push" className="flex flex-col gap-1 cursor-pointer">
                <span>{t('settingsPage.pushNotifications')}</span>
                <span className="text-xs text-muted-foreground font-normal">
                  {t('settingsPage.pushNotificationsDesc')}
                </span>
              </Label>
              <Switch 
                id="push" 
                checked={isSubscribed} 
                onCheckedChange={togglePush}
                disabled={isPushLoading || !isPushSupported}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="challenges" className="flex flex-col gap-1 cursor-pointer">
                <span>{t('settingsPage.challengeReminders')}</span>
                <span className="text-xs text-muted-foreground font-normal">
                  {t('settingsPage.challengeRemindersDesc')}
                </span>
              </Label>
              <Switch id="challenges" defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="votes" className="flex flex-col gap-1 cursor-pointer">
                <span>{t('settingsPage.votingResults')}</span>
                <span className="text-xs text-muted-foreground font-normal">
                  {t('settingsPage.votingResultsDesc')}
                </span>
              </Label>
              <Switch id="votes" defaultChecked />
            </div>
          </div>
        </DoneCard>

        {/* Email Section */}
        <DoneCard className="mb-4" hover={false}>
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <Mail className="w-4 h-4" />
            {t('settingsPage.emailPreferences')}
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="weekly" className="flex flex-col gap-1 cursor-pointer">
                <span>{t('settingsPage.weeklySummary')}</span>
                <span className="text-xs text-muted-foreground font-normal">
                  {t('settingsPage.weeklySummaryDesc')}
                </span>
              </Label>
              <Switch id="weekly" />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="marketing" className="flex flex-col gap-1 cursor-pointer">
                <span>{t('settingsPage.productUpdates')}</span>
                <span className="text-xs text-muted-foreground font-normal">
                  {t('settingsPage.productUpdatesDesc')}
                </span>
              </Label>
              <Switch id="marketing" />
            </div>
          </div>
        </DoneCard>

        {/* Danger Zone */}
        <DoneCard className="border-destructive/20" hover={false}>
          <h2 className="font-semibold mb-4 text-destructive">{t('settingsPage.dangerZone')}</h2>
          <div className="space-y-3">
            <Button
              variant="outline"
              className="w-full rounded-button justify-start gap-2"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4" />
              {t('settingsPage.logOut')}
            </Button>
            <Button
              variant="outline"
              className="w-full rounded-button justify-start gap-2 text-destructive border-destructive/50 hover:bg-destructive/10"
              onClick={handleDeleteAccount}
            >
              <Trash2 className="w-4 h-4" />
              {t('settingsPage.deleteAccount')}
            </Button>
          </div>
        </DoneCard>
      </div>
    </Layout>
  );
};

export default Settings;