import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Loader2, Shield, User } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FormField } from '@/components/shared/FormField';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '../stores/authStore';
import { useTranslation } from '@/i18n';
import { getErrorMessage } from '@/lib/utils';

export default function ProfilePage() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);

  const schema = useMemo(
    () =>
      z
        .object({
          currentPassword: z.string().min(1, t('validation.required')),
          newPassword: z.string().min(6, t('validation.minLength', { min: 6 })),
          confirmPassword: z.string().min(1, t('validation.required')),
        })
        .refine((vals) => vals.newPassword === vals.confirmPassword, {
          path: ['confirmPassword'],
          message: t('validation.passwordMismatch'),
        }),
    [t]
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const mutation = useMutation({
    mutationFn: (values) =>
      authService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: () => {
      toast.success(t('auth.passwordUpdated'));
      reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div>
      <PageHeader title={t('auth.profile')} />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-4 w-4 text-blue-600" />
              {t('topbar.myAccount')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs text-slate-500">{t('common.name')}</p>
              <p className="text-sm font-medium text-slate-900">{user?.name || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t('common.email')}</p>
              <p className="text-sm font-medium text-slate-900">{user?.email || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t('auth.role')}</p>
              <Badge variant="default" className="mt-1">
                {user?.role || '-'}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t('auth.department')}</p>
              <p className="text-sm font-medium text-slate-900">
                {user?.department || '-'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-blue-600" />
              {t('auth.changePassword')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((vals) => mutation.mutate(vals))}
              className="space-y-4 max-w-md"
              noValidate
            >
              <FormField
                label={t('auth.currentPassword')}
                htmlFor="currentPassword"
                required
                error={errors.currentPassword?.message}
              >
                <Input
                  id="currentPassword"
                  type="password"
                  {...register('currentPassword')}
                />
              </FormField>

              <FormField
                label={t('auth.newPassword')}
                htmlFor="newPassword"
                required
                error={errors.newPassword?.message}
              >
                <Input
                  id="newPassword"
                  type="password"
                  {...register('newPassword')}
                />
              </FormField>

              <FormField
                label={t('auth.confirmNewPassword')}
                htmlFor="confirmPassword"
                required
                error={errors.confirmPassword?.message}
              >
                <Input
                  id="confirmPassword"
                  type="password"
                  {...register('confirmPassword')}
                />
              </FormField>

              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('common.save')}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
