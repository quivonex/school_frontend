import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Lock, LogIn, User } from 'lucide-react';
import { Alert, Button, Checkbox, FormField, Input, PasswordInput, Select } from '@/components/ui';
import { useForm } from '@/components/form/useForm';
import { AuthLayout } from '@/layout/AuthLayout';
import { useAuth } from '@/auth/useAuth';
import { isApiError } from '@/api/errors';
import { ROLE_LABELS, ROLES, isRole } from '@/config/roles';
import { tokenStorage } from '@/auth/tokenStorage';
import { required } from '@/utils/validators';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const ROLE_OPTIONS = ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] }));

/** Turns the backend's login failures into clear messages (accounts.views.LoginAPIView). */
export function loginErrorMessage(error: unknown): string {
  if (!isApiError(error)) return 'Login failed. Please try again.';
  if (error.status === 401) return 'Invalid username or password.';
  if (error.status === 403) return error.message || 'This account is disabled. Contact your school admin.';
  if (error.status === 429) return error.message || 'Too many attempts. Please wait a few minutes and try again.';
  if (error.status === 0) return error.message;
  return error.message || 'Login failed. Please try again.';
}

export function LoginPage() {
  useDocumentTitle('Sign in');
  const { login, signOutReason, clearSignOutReason } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { from?: string; message?: string } | null;
  const [remember, setRemember] = useState(tokenStorage.isRemembered());
  const [notice] = useState(state?.message ?? signOutReason);

  useEffect(() => {
    if (signOutReason) clearSignOutReason();
  }, [signOutReason, clearSignOutReason]);

  const form = useForm({
    initialValues: { username: '', password: '', role: '' },
    rules: { username: [required('Username')], password: [required('Password')] },
    onSubmit: async (values) => {
      try {
        await login(
          { username: values.username.trim(), password: values.password, ...(isRole(values.role) ? { role: values.role } : {}) },
          remember,
        );
        navigate(state?.from && state.from !== '/login' ? state.from : '/', { replace: true });
      } catch (error) {
        // Field errors (if any) are shown by useForm; otherwise show one clear message.
        if (isApiError(error) && Object.keys(error.fieldErrors).length && error.status === 400) throw error;
        form.setErrors({ _form: loginErrorMessage(error) });
      }
    },
  });

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your school account.">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        {notice && !form.errors._form && <Alert tone="info">{notice}</Alert>}
        {form.errors._form && <Alert tone="danger">{form.errors._form}</Alert>}

        <FormField label="Username" error={form.errors.username} required>
          <Input {...form.bind('username')} autoComplete="username" autoFocus leftIcon={<User className="h-4 w-4" />} placeholder="Your username" />
        </FormField>

        <FormField
          label="Password"
          error={form.errors.password}
          required
          labelAction={
            <Link to="/forgot-password" className="text-xs font-medium text-primary-600 hover:text-primary-700">
              Forgot password?
            </Link>
          }
        >
          <PasswordInput {...form.bind('password')} autoComplete="current-password" leftIcon={<Lock className="h-4 w-4" />} placeholder="Your password" />
        </FormField>

        <FormField label="Sign in as" hint="Optional. Pick your role if you have more than one account with this username.">
          <Select {...form.bind('role')} options={ROLE_OPTIONS} placeholder="Any role" />
        </FormField>

        <Checkbox
          name="remember"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          label="Keep me signed in"
          description="Don't tick this on a shared or public computer."
        />

        <Button type="submit" fullWidth size="lg" loading={form.submitting} leftIcon={<LogIn className="h-4 w-4" />}>
          Sign in
        </Button>
      </form>
      <p className="mt-6 text-center text-xs text-slate-500">
        Accounts are created by your school. Contact your school office if you don't have one.
      </p>
    </AuthLayout>
  );
}
