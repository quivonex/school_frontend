import { Link, useLocation, useNavigate } from 'react-router';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { Alert, Button, FormField, Input, PasswordInput } from '@/components/ui';
import { useForm } from '@/components/form/useForm';
import { AuthLayout } from '@/layout/AuthLayout';
import { authApi } from '@/api/auth';
import { matches, otp, required, strongPassword } from '@/utils/validators';
import { PasswordChecklist } from '@/pages/account/PasswordChecklist';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/** POST auth/password/reset/ {username | email, otp, new_password}. All sessions end on success. */
export function ResetPasswordPage() {
  useDocumentTitle('Reset password');
  const navigate = useNavigate();
  const state = useLocation().state as { mode?: 'username' | 'email'; value?: string } | null;

  const form = useForm({
    initialValues: { account: state?.value ?? '', otp: '', new_password: '', confirm: '' },
    rules: {
      account: [required('Username or e-mail')],
      otp: [required('Code'), otp],
      new_password: [required('New password'), strongPassword()],
      confirm: (values) => [required('Confirmation'), matches(() => values.new_password)],
    },
    onSubmit: async (values) => {
      const account = values.account.trim();
      // Use what the user chose on the previous page; otherwise an "@" means an e-mail address.
      const byEmail = state?.mode ? state.mode === 'email' && account === state.value : account.includes('@');
      const lookup = byEmail ? { email: account } : { username: account };
      await authApi.resetPassword(lookup, values.otp.trim(), values.new_password);
      navigate('/login', { replace: true, state: { message: 'Your password has been reset. Sign in with the new password.' } });
    },
  });

  return (
    <AuthLayout title="Set a new password" subtitle="Enter the code from the e-mail and choose a new password.">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        {form.errors._form && <Alert tone="danger">{form.errors._form}</Alert>}
        <FormField label="Username or e-mail" error={form.errors.account} required>
          <Input {...form.bind('account')} autoComplete="username" autoFocus={!state?.value} />
        </FormField>
        <FormField label="6-digit code" error={form.errors.otp} required>
          <Input
            {...form.bind('otp')}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus={Boolean(state?.value)}
            className="tracking-[0.4em]"
            placeholder="••••••"
          />
        </FormField>
        <FormField label="New password" error={form.errors.new_password} required>
          <PasswordInput {...form.bind('new_password')} autoComplete="new-password" />
        </FormField>
        <PasswordChecklist password={form.values.new_password} />
        <FormField label="Confirm new password" error={form.errors.confirm} required>
          <PasswordInput {...form.bind('confirm')} autoComplete="new-password" />
        </FormField>
        <Button type="submit" fullWidth size="lg" loading={form.submitting} leftIcon={<KeyRound className="h-4 w-4" />}>
          Reset password
        </Button>
      </form>
      <div className="mt-6 flex items-center justify-between text-sm">
        <Link to="/forgot-password" className="font-medium text-primary-600 hover:text-primary-700">
          Get a new code
        </Link>
        <Link to="/login" className="flex items-center gap-1.5 font-medium text-slate-500 hover:text-slate-700">
          <ArrowLeft className="h-4 w-4" /> Sign in
        </Link>
      </div>
    </AuthLayout>
  );
}
