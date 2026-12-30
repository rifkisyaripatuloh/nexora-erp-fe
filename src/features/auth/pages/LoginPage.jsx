import { useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Layers, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { FormField } from '@/components/shared/FormField';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '../stores/authStore';
import { useTranslation } from '@/i18n';
import { getErrorMessage } from '@/lib/utils';

export default function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setAuth = useAuthStore((state) => state.setAuth);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const schema = useMemo(
    () =>
      z.object({
        email: z
          .string()
          .min(1, t('validation.required'))
          .email(t('validation.invalidEmail')),
        password: z
          .string()
          .min(6, t('validation.minLength', { min: 6 })),
      }),
    [t]
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const data = await authService.login(values);
      setAuth({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });
      toast.success(t('auth.loginSuccess'));
      const redirectTo = location.state?.from?.pathname || '/dashboard';
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      <div className="hidden lg:flex flex-col justify-between bg-[#0F172A] p-12 text-white relative overflow-hidden">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="absolute -left-24 -bottom-24 h-80 w-80 rounded-full bg-indigo-500/15 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-lg">
            <Layers className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-wide">
              NEXORA <span className="text-blue-400">ERP</span>
            </p>
            <p className="text-xs text-slate-400">{t('app.tagline')}</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs text-blue-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{t('auth.sessionInfo')}</span>
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            {t('auth.enterpriseBannerTitle')}
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            {t('auth.enterpriseBannerDesc')}
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-500 border-t border-slate-800 pt-6">
          <span>© {new Date().getFullYear()} NEXORA ERP</span>
          <span>v1.0.0</span>
        </div>
      </div>

      <div className="flex flex-col p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Layers className="h-4 w-4" />
            </div>
            <span className="font-bold text-slate-900">
              NEXORA <span className="text-blue-600">ERP</span>
            </span>
          </div>
          <div className="ml-auto">
            <LanguageSwitcher />
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-8">
          <Card className="w-full max-w-md p-6 sm:p-8 shadow-md">
            <div className="mb-6">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                {t('auth.welcomeBack')}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                {t('auth.loginSubtitle')}
              </p>
            </div>

            {serverError && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <FormField
                label={t('auth.emailLabel')}
                htmlFor="email"
                required
                error={errors.email?.message}
              >
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder={t('auth.emailPlaceholder')}
                  {...register('email')}
                />
              </FormField>

              <FormField
                label={t('auth.passwordLabel')}
                htmlFor="password"
                required
                error={errors.password?.message}
              >
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder={t('auth.passwordPlaceholder')}
                    className="pr-10"
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </FormField>

              <Button
                type="submit"
                className="w-full h-10 mt-2"
                disabled={isSubmitting}
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isSubmitting ? t('auth.signingIn') : t('auth.signIn')}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
