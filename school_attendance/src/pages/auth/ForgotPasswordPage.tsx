import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowLeft, Mail, Send, User } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { useForm } from '@/components/form/useForm';
import { AuthLayout } from '@/layout/AuthLayout';
import { authApi } from '@/api/auth';
import { email as emailRule, required } from '@/utils/validators';
import { cn } from '@/utils/cn';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

type Mode = 'username' | 'email';

/** POST auth/password/forgot/: the backend answers the same way whether or not the account exists. */
export function ForgotPasswordPage() {
  useDocumentTitle('Forgot password');
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('username');
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const form = useForm({
    initialValues: { username: '', email: '' },
    rules: {
      username: () => (mode === 'username' ? [required('Username')] : []),
      email: () => (mode === 'email' ? [required('E-mail'), emailRule] : []),
    },
    onSubmit: async (values) => {
      const lookup = mode === 'username' ? { username: values.username.trim() } : { email: values.email.trim() };
      const result = await authApi.forgotPassword(lookup);
      setSentMessage(result.message || 'If an account exists, a code has been sent to its e-mail address.');
    },
  });

  const lookupValue = mode === 'username' ? form.values.username.trim() : form.values.email.trim();

  return (
    <AuthLayout title="Forgot your password?" subtitle="We'll e-mail a 6-digit code to the address on your account.">
      {sentMessage ? (
        <div className="space-y-5">
          <Alert tone="success" title="Check your e-mail">
            {sentMessage} The code is valid for a few minutes. Students: the code goes to the parent's e-mail.
          </Alert>
          <Button fullWidth size="lg" onClick={() => navigate('/reset-password', { state: { mode, value: lookupValue } })}>
            Enter the code
          </Button>
          <Button variant="ghost" fullWidth onClick={() => setSentMessage(null)}>
            Send another code
          </Button>
        </div>
      ) : (
        <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
          {form.errors._form && <Alert tone="danger">{form.errors._form}</Alert>}
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1" role="tablist" aria-label="Find account by">
            {(['username', 'email'] as Mode[]).map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={mode === value}
                onClick={() => {
                  setMode(value);
                  form.setErrors({});
                }}
                className={cn(
                  'rounded-md py-1.5 text-sm font-medium',
                  mode === value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700',
                )}
              >
                {value === 'username' ? 'Username' : 'E-mail'}
              </button>
            ))}
          </div>

          {mode === 'username' ? (
            <FormField label="Username" error={form.errors.username} required>
              <Input {...form.bind('username')} autoComplete="username" autoFocus leftIcon={<User className="h-4 w-4" />} />
            </FormField>
          ) : (
            <FormField label="E-mail address" error={form.errors.email} required hint="Students can use the parent's e-mail.">
              <Input {...form.bind('email')} type="email" autoComplete="email" autoFocus leftIcon={<Mail className="h-4 w-4" />} />
            </FormField>
          )}

          <Button type="submit" fullWidth size="lg" loading={form.submitting} leftIcon={<Send className="h-4 w-4" />}>
            Send code
          </Button>
          <p className="text-center text-xs text-slate-500">
            No e-mail on your account? Ask your school admin to reset your password.
          </p>
        </form>
      )}
      <Link to="/login" className="mt-6 flex items-center justify-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-700">
        <ArrowLeft className="h-4 w-4" /> Back to sign in
      </Link>
    </AuthLayout>
  );
}
