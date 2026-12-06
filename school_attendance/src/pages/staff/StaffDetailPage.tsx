import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { KeyRound, Pencil } from 'lucide-react';
import { staffApi } from '@/api/staff';
import { Alert, Badge, Button, Card, CardBody, CardHeader, ErrorState, PageHeader, PageLoader } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate, humanize } from '@/utils/format';
import { mediaUrl } from '@/utils/media';
import { Photo } from '@/pages/students/StudentTabs';
import { STAFF_FILES, staffName } from './staffFields';

export function StaffDetailPage() {
  return <RequireSchool>{(schoolId) => <StaffDetail schoolId={schoolId} />}</RequireSchool>;
}

function Field({ label, value }: { label: string; value: unknown }) {
  const text = value === null || value === undefined || value === '' ? null : String(value);
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-slate-800">{text ?? <span className="text-slate-400">-</span>}</dd>
    </div>
  );
}

function Group({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} />
      <CardBody>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>
      </CardBody>
    </Card>
  );
}

/** Staff profile, documents and account information. */
function StaffDetail({ schoolId }: { schoolId: number }) {
  const { id } = useParams();
  const { can } = usePermissions();
  const query = useAsync(async () => (await staffApi.get(Number(id))).data, [id]);
  const s = query.data;
  useDocumentTitle(s ? staffName(s) : 'Staff');
  if (query.loading) return <PageLoader />;
  if (query.error || !s) return <ErrorState message={query.error ?? 'Staff member not found.'} onRetry={query.reload} />;
  if (s.school !== schoolId) return <ErrorState message="This staff member belongs to another school." />;
  const v = (k: string) => s[k];

  return (
    <>
      <PageHeader
        title={staffName(s)}
        description={`${s.role} · ${s.designation} · ID ${s.id}`}
        actions={
          can('staff/staff/update/') && (
            <Link to={`/staff/${s.id}/edit`}>
              <Button leftIcon={<Pencil className="h-4 w-4" />}>Edit</Button>
            </Link>
          )
        }
      />
      <Card className="mb-5">
        <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Photo src={mediaUrl(s.staff_photo)} name={staffName(s)} size="h-16 w-16" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-2">
              <Badge tone={s.is_active ? 'success' : 'neutral'}>{s.is_active ? 'Active' : 'Inactive'}</Badge>
              <Badge tone="primary">{s.employment_type}</Badge>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {s.mobile_number} · joined {formatDate(v('joining_date') as string) || '-'}
            </p>
          </div>
        </CardBody>
      </Card>
      <div className="space-y-5">
        <Group title="Personal">
          <Field label="Gender" value={v('gender')} />
          <Field label="Date of birth" value={formatDate(v('date_of_birth') as string)} />
          <Field label="Marital status" value={v('marital_status')} />
          <Field label="Blood group" value={v('blood_group')} />
          <Field label="Nationality" value={v('nationality')} />
          <Field label="Religion" value={v('religion')} />
          <Field label="Caste" value={[v('caste'), v('sub_caste')].filter(Boolean).join(' · ')} />
          <Field label="Category" value={v('category')} />
          <Field label="Aadhaar" value={v('aadhar_no')} />
        </Group>
        <Group title="Contact">
          <Field label="Mobile" value={v('mobile_number')} />
          <Field label="Alternate" value={v('alternate_contact_number')} />
          <Field label="PIN code" value={v('pincode')} />
          <Field label="Permanent address" value={v('permanent_address')} />
          <Field label="Current address" value={v('current_address')} />
        </Group>
        <Group title="Job">
          <Field label="Qualification" value={v('highest_qualification')} />
          <Field label="Specialization" value={v('specialization')} />
          <Field label="University" value={[v('university_name'), v('passing_year')].filter(Boolean).join(', ')} />
          <Field label="Experience" value={v('total_experience') ? `${String(v('total_experience'))} years` : ''} />
          <Field label="Previous organization" value={[v('previous_organization'), v('previous_designation')].filter(Boolean).join(' · ')} />
          <Field label="Released on" value={formatDate(v('previous_release_date') as string)} />
        </Group>
        <Group title="Documents">
          {STAFF_FILES.map((k) => {
            const url = mediaUrl(s[k]);
            return (
              <div key={k}>
                <dt className="text-xs font-medium text-slate-500">{humanize(k)}</dt>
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
          })}
        </Group>
        <Group
          title={
            <span className="flex items-center gap-2">
              <KeyRound className="h-4 w-4" /> Account
            </span>
          }
        >
          {s.user ? (
            <>
              <Field label="Username" value={s.username} />
              <Field label="Login" value={s.is_active ? 'Enabled' : 'Disabled (inactive)'} />
              {can('auth/password/admin-reset/') && (
                <div>
                  <Link to="/users/password-reset" className="text-sm text-primary-600 hover:underline">
                    Reset password
                  </Link>
                </div>
              )}
            </>
          ) : (
            <div className="sm:col-span-3">
              <Alert tone="warning">No login yet. Edit the profile and fill in a username and password.</Alert>
            </div>
          )}
        </Group>
      </div>
    </>
  );
}
