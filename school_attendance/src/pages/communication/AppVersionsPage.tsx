import { useState } from 'react';
import { communicationApi, type AppKind } from '@/api/communication';
import { Alert, Button, Card, CardBody, CardHeader, FormField, PageHeader, Select, useToast } from '@/components/ui';
import { EntityFields } from '@/components/form/EntityForm';
import { useForm } from '@/components/form/useForm';
import { RequireSchool } from '@/school/RequireSchool';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { CommunicationTabs } from './CommunicationBits';

export function AppVersionsPage() {
  useDocumentTitle('App versions');
  return <RequireSchool>{(schoolId) => <AppVersions schoolId={schoolId} />}</RequireSchool>;
}

const YES_NO = [
  { value: 'false', label: 'No' },
  { value: 'true', label: 'Yes' },
];

/**
 * Update flags of the mobile apps per school (update_app/create*). The backend keeps one row per
 * school and app and updates it; it has no read endpoint for the super admin, so the form starts
 * empty and shows what was saved.
 */
function AppVersions({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const [kind, setKind] = useState<AppKind>('teacher');
  const [saved, setSaved] = useState<string | null>(null);
  const form = useForm<Record<string, string>>({
    initialValues: { version_code: '', is_force_update: 'false', mandatory_update: 'false', is_under_maintenance: 'false', clear_cache_version_code: '' },
    rules: { version_code: [(v: string) => (v.trim() ? null : 'Enter the version code.')] },
    onSubmit: async (v) => {
      await communicationApi.saveAppUpdate(kind, {
        school: schoolId,
        version_code: v.version_code.trim(),
        is_force_update: v.is_force_update,
        mandatory_update: v.mandatory_update,
        is_under_maintenance: v.is_under_maintenance,
        ...(v.clear_cache_version_code.trim() ? { clear_cache_version_code: v.clear_cache_version_code.trim() } : {}),
      });
      setSaved(`${kind} app: version ${v.version_code.trim()} saved.`);
      toast.success('App update saved');
    },
  });
  return (
    <>
      <PageHeader title="App versions" description="Tell the mobile apps of this school which version is current and whether to force an update." />
      <CommunicationTabs />
      <Card className="max-w-2xl">
        <CardHeader title="Update settings" />
        <CardBody className="space-y-4">
          {saved && <Alert tone="success">{saved}</Alert>}
          {form.errors._form && <Alert tone="danger">{form.errors._form}</Alert>}
          <FormField label="App">
            <Select
              value={kind}
              onChange={(e) => setKind(e.target.value as AppKind)}
              options={[
                { value: 'teacher', label: 'Teacher app' },
                { value: 'student', label: 'Student app' },
                { value: 'driver', label: 'Driver app' },
              ]}
            />
          </FormField>
          <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
            <EntityFields
              fields={[
                { name: 'version_code', label: 'Current version code', required: true, maxLength: 20 },
                { name: 'clear_cache_version_code', label: 'Clear-cache version code', maxLength: 20 },
                { name: 'is_force_update', label: 'Force update', type: 'select', options: YES_NO },
                { name: 'mandatory_update', label: 'Mandatory update', type: 'select', options: YES_NO },
                { name: 'is_under_maintenance', label: 'Under maintenance', type: 'select', options: YES_NO },
              ]}
              values={form.values}
              errors={form.errors}
              setValue={form.setValue}
            />
            <Button type="submit" loading={form.submitting}>
              Save
            </Button>
          </form>
        </CardBody>
      </Card>
    </>
  );
}
