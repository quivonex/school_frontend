import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Save } from 'lucide-react';
import { schoolsApi, type School } from '@/api/schools';
import { compact } from '@/api/lists';
import { Alert, Button, Card, CardBody, CardHeader, ErrorState, FileInput, FormField, PageHeader, PageLoader, useToast } from '@/components/ui';
import { EntityFields, rulesFrom, type FieldDef } from '@/components/form/EntityForm';
import { useForm } from '@/components/form/useForm';
import { useAuth } from '@/auth/useAuth';
import { useSchool } from '@/school/SchoolContext';
import { useAsync } from '@/hooks/useAsync';
import { useGeography } from '@/hooks/useGeography';
import { useTrusts } from '@/hooks/useTrusts';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ForbiddenPage } from '@/pages/errors/ForbiddenPage';
import { SCHOOL_FIELDS, SCHOOL_SECTIONS, schoolToValues } from './schoolFields';

/** Create (super admin) or edit (super admin, or the school's own admin) a school. Multipart for files. */
export function SchoolFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const { user } = useAuth();
  useDocumentTitle(isNew ? 'New school' : 'Edit school');

  const allowed = isNew ? user?.role === 'SUPERADMIN' : user?.role === 'SUPERADMIN' || (user?.role === 'ADMIN' && String(user.school) === id);
  const existing = useAsync(async () => (isNew ? null : schoolsApi.getSchool(Number(id))), [id]);

  if (!allowed) return <ForbiddenPage />;
  if (existing.loading) return <PageLoader />;
  if (existing.error) return <ErrorState message={existing.error} onRetry={existing.reload} />;
  return <SchoolForm school={existing.data} />;
}

function SchoolForm({ school }: { school: School | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { reloadSchools } = useSchool();
  const geo = useGeography(true);
  const trusts = useTrusts();
  const [files, setFiles] = useState<{ school_logo: File | null; grant_certificate: File | null }>({ school_logo: null, grant_certificate: null });

  const form = useForm({
    initialValues: schoolToValues(school),
    rules: rulesFrom(SCHOOL_FIELDS),
    onSubmit: async (values) => {
      const upload = { school_logo: files.school_logo ?? undefined, grant_certificate: files.grant_certificate ?? undefined };
      const saved = school
        ? await schoolsApi.updateSchool({ ...values, id: school.id, ...upload }) // empty values clear optional fields
        : await schoolsApi.createSchool({ ...compact(values), ...upload });
      reloadSchools();
      toast.success(school ? 'School updated' : 'School created', saved?.school_name);
      navigate(`/platform/schools/${saved?.id ?? school?.id ?? ''}`, { replace: true });
    },
  });
  const { values, setValue } = form;

  // Fill dropdown options; a change of state / district clears the dependent choice.
  const sections = useMemo(
    () =>
      SCHOOL_SECTIONS.map((section) => ({
        ...section,
        fields: section.fields.map((field): FieldDef => {
          switch (field.name) {
            case 'trust':
              return {
                ...field,
                loading: trusts.loading,
                options: (trusts.data?.trusts ?? []).map((t) => ({ value: String(t.id), label: t.name, description: t.registration_number })),
                hint: 'Trusts linked to schools, or created on the Trusts page.',
                onValueChange: (value) => {
                  const trust = trusts.data?.trusts.find((t) => String(t.id) === value);
                  if (trust) setValue('trust_name', trust.name);
                },
              };
            case 'state':
              return { ...field, loading: geo.loading, options: geo.stateOptions, onValueChange: () => {
                  setValue('district', '');
                  setValue('taluka', '');
                },
              };
            case 'district':
              return {
                ...field,
                disabled: !values.state,
                options: geo.districtOptions(values.state),
                onValueChange: () => setValue('taluka', ''),
              };
            case 'taluka':
              return { ...field, disabled: !values.district, options: geo.talukaOptions(values.district) };
            default:
              return field;
          }
        }),
      })),
    [geo, trusts.data, trusts.loading, values.state, values.district, setValue],
  );

  // Show the server time "08:30:00" as "08:30" in the time inputs.
  useEffect(() => {
    for (const key of ['school_start_time', 'school_end_time']) {
      const v = values[key];
      if (v && /^\d{2}:\d{2}:\d{2}/.test(v)) setValue(key, v.slice(0, 5));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <PageHeader
        title={school ? `Edit ${school.school_name}` : 'New school'}
        description={school ? 'Update the school profile.' : 'Create a school. Add its admin afterwards on the School admins page.'}
      />
      <form onSubmit={form.handleSubmit} noValidate className="space-y-5">
        {form.errors._form && <Alert tone="danger">{form.errors._form}</Alert>}
        {sections.map((section) => (
          <Card key={section.title}>
            <CardHeader title={section.title} />
            <CardBody>
              <EntityFields fields={section.fields} values={values} errors={form.errors} setValue={setValue} />
            </CardBody>
          </Card>
        ))}
        <Card>
          <CardHeader title="Files" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <FormField label="School logo" hint="PNG or JPG, up to 5 MB.">
              <FileInput
                accept="image/*"
                value={files.school_logo}
                currentUrl={school?.school_logo_url ?? school?.school_logo}
                onChange={(file) => setFiles((f) => ({ ...f, school_logo: file }))}
                onError={(message) => toast.error('File not accepted', message)}
              />
            </FormField>
            <FormField label="Grant certificate" hint="Image, up to 5 MB.">
              <FileInput
                accept="image/*"
                value={files.grant_certificate}
                currentUrl={school?.grant_certificate_url ?? school?.grant_certificate}
                onChange={(file) => setFiles((f) => ({ ...f, grant_certificate: file }))}
                onError={(message) => toast.error('File not accepted', message)}
              />
            </FormField>
          </CardBody>
        </Card>
        {/* Save bar stays visible while scrolling the long form. */}
        <div className="sticky bottom-0 z-10 -mx-4 flex justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <Button variant="outline" onClick={() => navigate(-1)} disabled={form.submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={form.submitting} leftIcon={<Save className="h-4 w-4" />}>
            {school ? 'Save changes' : 'Create school'}
          </Button>
        </div>
      </form>
    </>
  );
}
