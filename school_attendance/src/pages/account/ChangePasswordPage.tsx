import { KeyRound, Save } from 'lucide-react';
import { Alert, Button, Card, CardBody, CardFooter, CardHeader, FormField, PageHeader, PasswordInput, useToast } from '@/components/ui';
import { useForm } from '@/components/form/useForm';
import { authApi } from '@/api/auth';
import { useAuth } from '@/auth/useAuth';
import { matches, required, strongPassword } from '@/utils/validators';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { PasswordChecklist } from './PasswordChecklist';

const EMPTY = { old_password: '', new_password: '', confirm: '' };

/** POST auth/change-password/: returns a new token pair (other devices are signed out by the server). */
export function ChangePasswordPage() {
  useDocumentTitle('Change password');
  const { user, replaceTokens } = useAuth();
  const toast = useToast();

  const form = useForm({
    initialValues: EMPTY,
    rules: {
      old_password: [required('Current password')],
      new_password: (values) => [
        required('New password'),
        strongPassword(user?.role),
        (value: string) => (value && value === values.old_password ? 'Choose a password different from the current one.' : null),
      ],
      confirm: (values) => [required('Confirmation'), matches(() => values.new_password)],
    },
    onSubmit: async (values) => {
      const result = await authApi.changePassword(values.old_password, values.new_password);
      if (result.data?.access_token) await replaceTokens(result.data);
      form.setValues(EMPTY);
      toast.success('Password changed', 'Your other devices have been signed out.');
    },
  });

  return (
    <>
      <PageHeader title="Change password" description="Choose a strong password you don't use anywhere else." />
      <Card className="max-w-2xl">
        <CardHeader icon={<KeyRound className="h-5 w-5" />} title="Password" description={`Signed in as @${user?.username ?? ''}`} />
        <form onSubmit={form.handleSubmit} noValidate>
          <CardBody className="space-y-4">
            {form.errors._form && <Alert tone="danger">{form.errors._form}</Alert>}
            <FormField label="Current password" error={form.errors.old_password} required>
              <PasswordInput {...form.bind('old_password')} autoComplete="current-password" />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="New password" error={form.errors.new_password} required>
                <PasswordInput {...form.bind('new_password')} autoComplete="new-password" />
              </FormField>
              <FormField label="Confirm new password" error={form.errors.confirm} required>
                <PasswordInput {...form.bind('confirm')} autoComplete="new-password" />
              </FormField>
            </div>
            <PasswordChecklist password={form.values.new_password} role={user?.role} />
          </CardBody>
          <CardFooter>
            <Button variant="outline" onClick={() => form.setValues(EMPTY)} disabled={form.submitting}>
              Clear
            </Button>
            <Button type="submit" loading={form.submitting} leftIcon={<Save className="h-4 w-4" />}>
              Update password
            </Button>
          </CardFooter>
        </form>
      </Card>
    </>
  );
}
