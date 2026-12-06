import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Pencil, Trash2 } from 'lucide-react';
import { admissionsApi } from '@/api/admissions';
import { errorMessage } from '@/api/errors';
import { Badge, Button, Card, CardBody, CardHeader, ConfirmDialog, ErrorState, PageHeader, PageLoader, useToast } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/utils/format';
import { mediaUrl } from '@/utils/media';
import { AdmissionTabs } from './AdmissionTabs';
import { fullName } from './labels';
import { admissionFileUrls, admissionSections, admissionToValues } from './admissionFields';

export function ApplicationDetailPage() {
  return <RequireSchool>{(schoolId) => <ApplicationDetail schoolId={schoolId} />}</RequireSchool>;
}

/** Read-only view of an admission form, grouped like the form steps, with document links. */
function ApplicationDetail({ schoolId }: { schoolId: number }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = usePermissions();
  const query = useAsync(() => admissionsApi.getForm(Number(id)), [id]);
  const [confirm, setConfirm] = useState(false);
  const form = query.data;
  useDocumentTitle(form ? fullName(form) : 'Admission form');

  if (query.loading) return <PageLoader />;
  if (query.error || !form) return <ErrorState message={query.error ?? 'Admission form not found.'} onRetry={query.reload} />;
  if (form.school !== null && form.school !== schoolId) return <ErrorState message="This form belongs to another school." />;

  const values = admissionToValues(form);
  const sections = admissionSections(values, () => undefined, { isNew: false });
  const urls = admissionFileUrls(form);
  const display = (name: string, type?: string) => {
    const v = values[name];
    if (!v) return null;
    if (type === 'date') return formatDate(v);
    if (type === 'checkbox') return v === 'true' ? 'Yes' : 'No';
    return v;
  };

  return (
    <>
      <PageHeader
        title={fullName(form)}
        description={`Form #${form.id} · class ${form.class_for_admission} · ${form.academic_year} · applied ${formatDate(form.date_of_application)}`}
        actions={
          <>
            {can('student_addmission/admission_update/') && (
              <Link to={`/admissions/applications/${form.id}/edit`}>
                <Button leftIcon={<Pencil className="h-4 w-4" />}>Edit</Button>
              </Link>
            )}
            {can('student_addmission/admission_delete/') && (
              <Button variant="ghost" leftIcon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirm(true)}>
                Delete
              </Button>
            )}
          </>
        }
      />
      <AdmissionTabs />
      <div className="mb-5 flex flex-wrap gap-2">
        <Badge tone="primary">{form.admission_type || 'Type not set'}</Badge>
        {values.rte_eligibility === 'true' && <Badge tone="info">RTE eligible</Badge>}
      </div>
      <div className="space-y-5">
        {sections.map((section) => (
          <Card key={section.key}>
            <CardHeader title={section.title} />
            <CardBody>
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                {section.fields
                  .filter((f) => !f.hidden)
                  .map((f) => {
                    if (f.type === 'file') {
                      const url = mediaUrl(urls[f.name]);
                      return (
                        <div key={f.name}>
                          <dt className="text-xs font-medium text-slate-500">{f.label}</dt>
                          <dd className="mt-0.5 text-sm">
                            {url ? (
                              <a href={url} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline">
                                Open
                              </a>
                            ) : (
                              <span className="text-slate-400">Not uploaded</span>
                            )}
                          </dd>
                        </div>
                      );
                    }
                    const text = display(f.name, f.type);
                    return (
                      <div key={f.name} className={f.wide ? 'sm:col-span-2 lg:col-span-3' : undefined}>
                        <dt className="text-xs font-medium text-slate-500">{f.label}</dt>
                        <dd className="mt-0.5 break-words text-sm text-slate-800">{text ?? <span className="text-slate-400">-</span>}</dd>
                      </div>
                    );
                  })}
              </dl>
            </CardBody>
          </Card>
        ))}
      </div>
      <ConfirmDialog
        open={confirm}
        title="Delete this admission form?"
        message="The form and its record are deleted permanently."
        confirmLabel="Delete"
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          try {
            await admissionsApi.deleteForm(form.id);
            toast.success('Admission form deleted');
            navigate('/admissions/applications', { replace: true });
          } catch (err) {
            toast.error('Could not delete', errorMessage(err));
            setConfirm(false);
          }
        }}
      />
    </>
  );
}
