import { useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/shared/FormField';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { NexoraLogo } from '@/components/shared/NexoraLogo';
import { ErpFlowShowcase } from '@/components/shared/ErpFlowShowcase';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '../stores/authStore';
import { useTranslation } from '@/i18n';
import { getErrorMessage } from '@/lib/utils';

export default function LoginPage() {
  const { t, language } = useTranslation();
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
    <div className="min-h-screen grid lg:grid-cols-12 bg-drafting-light">
      {/* Left Architectural Explainer Panel (Viral Detailing Animation) */}
      <div className="hidden lg:flex lg:col-span-7 xl:col-span-7 flex-col justify-between gap-6 bg-drafting-dark p-8 xl:p-12 text-white relative overflow-hidden border-r border-white/10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(29,78,216,0.16),transparent_48%)]" />

        {/* Brand header */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <NexoraLogo className="h-9 w-9" animated />
            <div>
              <p className="font-display text-base font-bold tracking-[0.12em]">
                NEXORA <span className="text-blue-400">ERP</span>
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                {t('app.tagline')}
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-2 rounded border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>{t('auth.sessionInfo')}</span>
          </div>
        </div>

        {/* Interactive Animated ERP Architecture Flow */}
        <div className="relative z-10 my-auto max-w-2xl w-full mx-auto">
          <ErpFlowShowcase />
        </div>

        {/* Footer telemetry */}
        <div className="relative z-10 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500 border-t border-white/10 pt-5">
          <span>© {new Date().getFullYear()} NEXORA ERP</span>
          <span>NODE.JS · MYSQL 8 · PRISMA</span>
        </div>
      </div>

      {/* Right Login Column */}
      <div className="lg:col-span-5 xl:col-span-5 flex flex-col justify-between p-6 sm:p-10 bg-canvas">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-ink-950 text-white">
              <NexoraLogo className="h-5 w-5" />
            </div>
            <span className="font-display font-bold tracking-[0.08em] text-slate-900">
              NEXORA <span className="text-cobalt">ERP</span>
            </span>
          </div>
          <div className="ml-auto">
            <LanguageSwitcher />
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[390px] animate-reveal-up">
            <div className="mb-8 space-y-2.5">
              <div className="inline-flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-cobalt">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{language === 'en' ? 'SECURE WORKSPACE' : 'RUANG KERJA AMAN'}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-ink-950">
                {t('auth.welcomeBack')}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {t('auth.loginSubtitle')}
              </p>
            </div>

            <div className="rounded-lg border border-hairline bg-white p-6 sm:p-7 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
              {serverError && (
                <div
                  role="alert"
                  className="mb-5 rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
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
                    className="h-10 bg-canvas/40 focus-visible:bg-white"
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
                      className="h-10 pr-10 bg-canvas/40 focus-visible:bg-white"
                      {...register('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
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
                  className="w-full h-10 mt-2 font-semibold group"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  <span>{isSubmitting ? t('auth.signingIn') : t('auth.signIn')}</span>
                  {!isSubmitting && (
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  )}
                </Button>
              </form>
            </div>

            <div className="mt-5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
              <span>RBAC · JWT ROTATION</span>
              <span>TLS 1.3</span>
            </div>
          </div>
        </div>

        {/* Mobile animated showcase */}
        <div className="lg:hidden mt-6 -mx-6 -mb-6 sm:-mx-10 sm:-mb-10 bg-drafting-dark p-6 sm:p-8 text-white border-t border-white/10">
          <ErpFlowShowcase compact />
        </div>

        <div className="hidden lg:flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
          <span>{t('app.name')}</span>
          <span>v1.0.0</span>
        </div>
      </div>
    </div>
  );
}
