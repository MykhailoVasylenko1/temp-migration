import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2, Target, ArrowLeft } from 'lucide-react';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { z } from 'zod';
import { getSafeErrorMessage, logError } from '@/lib/errorHandler';
import { lovable } from '@/integrations/lovable';

type AuthMode = 'welcome' | 'signin' | 'signup';

const Auth = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, loading, signIn, signUp } = useAuth();
  
  // Create schemas with translated messages
  const emailSchema = z.string().email(t('auth.validation.emailRequired'));
  const passwordSchema = z.string().min(6, t('auth.validation.passwordMin'));
  const usernameSchema = z.string()
    .min(3, t('auth.validation.usernameMin'))
    .max(20, t('auth.validation.usernameMax'))
    .regex(/^[a-zA-Z0-9_]+$/, t('auth.validation.usernameFormat'));
  const fullNameSchema = z.string()
    .min(2, t('auth.validation.fullNameMin'))
    .max(50, t('auth.validation.fullNameMax'));
  
  const [mode, setMode] = useState<AuthMode>('welcome');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!loading && user) {
      navigate('/');
    }
  }, [user, loading, navigate]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    const emailResult = emailSchema.safeParse(email);
    if (!emailResult.success) {
      newErrors.email = emailResult.error.errors[0].message;
    }
    
    const passwordResult = passwordSchema.safeParse(password);
    if (!passwordResult.success) {
      newErrors.password = passwordResult.error.errors[0].message;
    }
    
    if (mode === 'signup') {
      const fullNameResult = fullNameSchema.safeParse(fullName);
      if (!fullNameResult.success) {
        newErrors.fullName = fullNameResult.error.errors[0].message;
      }
      
      const usernameResult = usernameSchema.safeParse(username);
      if (!usernameResult.success) {
        newErrors.username = usernameResult.error.errors[0].message;
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isSubmitting) return;
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    
    try {
      if (mode === 'signin') {
        const { data, error } = await signIn(email, password);
        
        if (error) {
          console.error('SignIn error:', error);
          toast.error(getSafeErrorMessage(error));
          return;
        }
        
        if (data) {
          toast.success(t('auth.signIn.success'));
          navigate('/');
        }
      } else if (mode === 'signup') {
        const { data, error } = await signUp(email, password, fullName, username);
        
        if (error) {
          console.error('SignUp error:', error);
          toast.error(getSafeErrorMessage(error));
          return;
        }
        
        if (data) {
          toast.success(t('auth.signUp.success'));
          navigate('/');
        }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t('common.error');
      console.error('Auth error:', err);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth('google', {
        redirect_uri: window.location.origin,
      });
      
      if (result.redirected) {
        return;
      }
      
      if (result.error) {
        logError('Auth:googleSignIn', result.error);
        toast.error(getSafeErrorMessage(result.error));
        return;
      }
      
      toast.success(t('auth.social.googleSuccess'));
      navigate('/');
    } catch (error) {
      logError('Auth:googleSignIn', error);
      toast.error(getSafeErrorMessage(error));
    } finally {
      setIsGoogleLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Welcome screen
  if (mode === 'welcome') {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
          {/* Logo and tagline */}
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Target className="h-12 w-12 text-foreground" />
              <span className="text-4xl font-bold tracking-tight">{t('auth.welcomeScreen.title')}</span>
            </div>
            <p className="text-lg text-muted-foreground max-w-sm">
              {t('auth.welcomeScreen.tagline')}
            </p>
          </div>

          {/* Features preview */}
          <div className="space-y-4 mb-12 max-w-sm w-full">
            <div className="flex items-center gap-4 p-4 bg-card rounded-lg">
              <div className="h-10 w-10 rounded-full bg-success/10 flex items-center justify-center">
                <span className="text-xl">🎯</span>
              </div>
              <div>
                <h3 className="font-semibold text-sm">{t('auth.welcomeScreen.features.createChallenges.title')}</h3>
                <p className="text-xs text-muted-foreground">{t('auth.welcomeScreen.features.createChallenges.description')}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-card rounded-lg">
              <div className="h-10 w-10 rounded-full bg-warning/10 flex items-center justify-center">
                <span className="text-xl">⚖️</span>
              </div>
              <div>
                <h3 className="font-semibold text-sm">{t('auth.welcomeScreen.features.communityValidation.title')}</h3>
                <p className="text-xs text-muted-foreground">{t('auth.welcomeScreen.features.communityValidation.description')}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-card rounded-lg">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-xl">⭐</span>
              </div>
              <div>
                <h3 className="font-semibold text-sm">{t('auth.welcomeScreen.features.earnKarma.title')}</h3>
                <p className="text-xs text-muted-foreground">{t('auth.welcomeScreen.features.earnKarma.description')}</p>
              </div>
            </div>
          </div>

          {/* CTA buttons */}
          <div className="w-full max-w-sm space-y-3">
            <Button 
              className="w-full h-12 text-base font-semibold"
              onClick={() => setMode('signup')}
            >
              {t('auth.welcomeScreen.getStarted')}
            </Button>
            <Button 
              variant="outline" 
              className="w-full h-12 text-base font-medium"
              onClick={() => setMode('signin')}
            >
              {t('auth.welcomeScreen.haveAccount')}
            </Button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 pb-8 text-center space-y-4">
          <div className="max-w-[200px] mx-auto">
            <LanguageSwitcher />
          </div>
          <p className="text-xs text-muted-foreground">
            {t('auth.welcomeScreen.termsNotice')}
          </p>
        </div>
      </div>
    );
  }

  // Sign in / Sign up form
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="px-4 py-4 flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setMode('welcome')}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.back')}
        </Button>
        <div className="w-[160px]">
          <LanguageSwitcher />
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-12">
        {/* Logo */}
        <div className="flex items-center gap-2 mb-8">
          <Target className="h-8 w-8 text-foreground" />
          <span className="text-2xl font-bold tracking-tight">{t('auth.welcomeScreen.title')}</span>
        </div>

        {/* Form */}
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-bold text-center mb-2">
            {mode === 'signin' ? t('auth.signIn.title') : t('auth.signUp.title')}
          </h1>
          <p className="text-center text-muted-foreground mb-8">
            {mode === 'signin' 
              ? t('auth.signIn.subtitle')
              : t('auth.signUp.subtitle')}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="fullName">{t('auth.fields.fullName')}</Label>
                  <Input
                    id="fullName"
                    type="text"
                    placeholder={t('auth.fields.fullNamePlaceholder')}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={errors.fullName ? 'border-destructive' : ''}
                  />
                  {errors.fullName && (
                    <p className="text-xs text-destructive">{errors.fullName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="username">{t('auth.fields.username')}</Label>
                  <Input
                    id="username"
                    type="text"
                    placeholder={t('auth.fields.usernamePlaceholder')}
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    className={errors.username ? 'border-destructive' : ''}
                  />
                  {errors.username && (
                    <p className="text-xs text-destructive">{errors.username}</p>
                  )}
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">{t('auth.fields.email')}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t('auth.fields.emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={errors.email ? 'border-destructive' : ''}
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t('auth.fields.password')}</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t('auth.fields.passwordPlaceholder')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={errors.password ? 'border-destructive pr-10' : 'pr-10'}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
              {errors.password && (
                <p className="text-xs text-destructive">{errors.password}</p>
              )}
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 text-base font-semibold"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {mode === 'signin' ? t('auth.signIn.loading') : t('auth.signUp.loading')}
                </>
              ) : (
                mode === 'signin' ? t('auth.signIn.button') : t('auth.signUp.button')
              )}
            </Button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">{t('auth.social.orContinueWith')}</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full h-12 text-base font-medium gap-3"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading}
          >
            {isGoogleLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
            )}
            {t('auth.social.google')}
          </Button>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              {mode === 'signin' ? (
                <>
                  {t('auth.signIn.noAccount')}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setErrors({});
                    }}
                    className="font-medium text-foreground hover:underline"
                  >
                    {t('auth.signIn.signUpLink')}
                  </button>
                </>
              ) : (
                <>
                  {t('auth.signUp.hasAccount')}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setErrors({});
                    }}
                    className="font-medium text-foreground hover:underline"
                  >
                    {t('auth.signUp.signInLink')}
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
