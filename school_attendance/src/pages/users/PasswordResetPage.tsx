import { KeyRound, Save } from 'lucide-react';
import { usersApi } from '@/api/users';
import { Alert, Button, Card, CardBody, CardFooter, CardHeader, FormField, Input, PageHeader, PasswordInput, useToast } from '@/components/ui';
import { useForm } from '@/components/form/useForm';
import { useAuth } from '@/auth/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { matches, passwordProblems, required } from '@/utils/validators';
import { PasswordChecklist } from '@/pages/account/PasswordChecklist';

const EMPTY = { username: '', new_password: '', confirm: '' };

/**
 * POST auth/password/admin-reset/ for users who cannot use the e-mail code (most students,
 * drivers and staff). Super admin: anyone. School admin: teachers, students, staff and drivers
 * of their own school (the server checks the target). All sessions of that user end.
 */
export function PasswordResetPage() {
  useDocumentTitle('Password reset');
  const { user } = useAuth();
  const toast = useToast();
  const isSuperAdmin = user?.role === 'SUPERADMIN';

  const form = useForm({
    initialValues: EMPTY,
    rules: {
      username: [required('Username')],
      // The target's role is not known here: the basic rule always applies; the server adds the
      // admin rule (letters + numbers) when the target is an admin.
      new_password: [required('New password'), (v: string) => passwordProblems(v)[0] ?? null],
      confirm: (values) => [required('Confirmation'), matches(() => values.new_password)],
    },
    onSubmit: async (values) => {
      const result = await usersApi.adminResetPassword({ username: values.username.trim(), new_password: values.new_password });
      toast.success('Password reset', `${result.data.username} must sign in again with the new password.`);
      form.setValues(EMPTY);
    },
  });

  return (
    <>
      <PageHeader title="Password reset" description="Set a new password for a user who can't reset it by e-mail." />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader icon={<KeyRound className="h-5 w-5" />} title="Reset a user's password" />
          <form onSubmit={form.handleSubmit} noValidate>
            <CardBody className="space-y-4">
              {form.errors._form && <Alert tone="danger">{form.errors._form}</Alert>}
              <FormField label="Username" error={form.errors.username} required hint="The user's sign-in name.">
                <Input {...form.bind('username')} autoComplete="off" />
              </FormField>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="New password" error={form.errors.new_password} required>
                  <PasswordInput {...form.bind('new_password')} />
                </FormField>
                <FormField label="Confirm new password" error={form.errors.confirm} required>
                  <PasswordInput {...form.bind('confirm')} />
                </FormField>
              </div>
              <PasswordChecklist password={form.values.new_password} />
            </CardBody>
            <CardFooter>
              <Button type="submit" loading={form.submitting} leftIcon={<Save className="h-4 w-4" />}>
                Reset password
              </Button>
            </CardFooter>
          </form>
        </Card>
        <Card>
          <CardHeader title="Good to know" />
          <CardBody className="space-y-2 text-sm text-slate-600">
            <p>{isSuperAdmin ? 'You can reset any account.' : 'You can reset teachers, students, staff and drivers of your school.'}</p>
            <p>The user is signed out on every device and any lockout is cleared.</p>
            <p>Share the new password privately and ask the user to change it after signing in.</p>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
