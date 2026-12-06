import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { CalendarDays, FileText, KeyRound, Pencil, Trash2, Upload, User, Wallet } from 'lucide-react';
import { teacherName, teachersApi, type Teacher, type TeacherDocuments } from '@/api/teachers';
import { errorMessage } from '@/api/errors';
import { Alert, Badge, Button, Card, CardBody, CardHeader, ConfirmDialog, ErrorState, FileInput, FormField, PageHeader, PageLoader, useToast } from '@/components/ui';
import { DataTable } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';
import { mediaUrl } from '@/utils/media';
import { Photo } from '@/pages/students/StudentTabs';
import { TeacherTabs } from './TeacherTabs';
import { TeacherSalaryTab } from './TeacherSalaryTab';

type Tab = 'profile' | 'documents' | 'salary' | 'leave' | 'account';

export function TeacherDetailPage() {
  return <RequireSchool>{(schoolId) => <TeacherDetail schoolId={schoolId} />}</RequireSchool>;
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

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} />
      <CardBody>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>
      </CardBody>
    </Card>
  );
}

/** Teacher page with tabs: Profile, Documents, Salary & payments, Leave, Account. */
function TeacherDetail({ schoolId }: { schoolId: number }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = usePermissions();
  const query = useAsync(async () => (await teachersApi.get(Number(id))).data, [id]);
  const [tab, setTab] = useState<Tab>('profile');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const t = query.data;
  useDocumentTitle(t ? teacherName(t) : 'Teacher');

  if (query.loading) return <PageLoader />;
  if (query.error || !t) return <ErrorState message={query.error ?? 'Teacher not found.'} onRetry={query.reload} />;
  if (t.school !== schoolId) return <ErrorState message="This teacher belongs to another school." />;

  const v = (k: string) => t[k];
  const tabs: Array<{ key: Tab; label: string; icon: ReactNode; show: boolean }> = [
    { key: 'profile', label: 'Profile', icon: <User className="h-4 w-4" />, show: true },
    { key: 'documents', label: 'Documents', icon: <FileText className="h-4 w-4" />, show: can('teacher_profile/teacher_document_retrieve/') },
    { key: 'salary', label: 'Salary & payments', icon: <Wallet className="h-4 w-4" />, show: can('teacher_profile/teacher_payment/retrieve/') || can('teacher_profile/teacher_report/create/') },
    { key: 'leave', label: 'Leave', icon: <CalendarDays className="h-4 w-4" />, show: true },
    { key: 'account', label: 'Account', icon: <KeyRound className="h-4 w-4" />, show: true },
  ];

  return (
    <>
      <PageHeader
        title={teacherName(t)}
        description={`${t.designation} · ${String(v('employment_type') ?? '')} · ID ${t.id}`}
        actions={
          <>
            {can('teacher_profile/teacher_update/') && (
              <Link to={`/teachers/${t.id}/edit`}>
                <Button leftIcon={<Pencil className="h-4 w-4" />}>Edit</Button>
              </Link>
            )}
            {can('teacher_profile/teacher_delete/') && (
              <Button variant="ghost" leftIcon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirmDelete(true)}>
                Delete
              </Button>
            )}
          </>
        }
      />
      <TeacherTabs />
      <Card className="mb-5">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <Photo src={mediaUrl(t.teacher_photo)} name={teacherName(t)} size="h-16 w-16" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-2">
              <Badge tone={t.is_active ? 'success' : 'neutral'}>{t.is_active ? 'Active' : 'Inactive'}</Badge>
              <Badge tone="primary">{t.role}</Badge>
              {v('reporting_completed') === false && <Badge tone="warning">Reporting pending</Badge>}
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {t.mobile_number} · joined {formatDate(v('joining_date') as string) || '-'}
            </p>
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 scrollbar-thin" role="tablist">
          {tabs
            .filter((x) => x.show)
            .map((x) => (
              <button
                key={x.key}
                role="tab"
                aria-selected={tab === x.key}
                onClick={() => setTab(x.key)}
                className={cn(
                  'flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium',
                  tab === x.key ? 'border-primary-600 text-primary-700' : 'border-transparent text-slate-500 hover:text-slate-800',
                )}
              >
                {x.icon}
                {x.label}
              </button>
            ))}
        </div>
      </Card>

      {tab === 'profile' && (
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
            <Field label="Medical conditions" value={v('medical_conditions')} />
          </Group>
          <Group title="Contact">
            <Field label="Mobile" value={v('mobile_number')} />
            <Field label="Alternate" value={v('alternate_contact_number')} />
            <Field label="PIN code" value={v('pincode')} />
            <Field label="Permanent address" value={v('permanent_address')} />
            <Field label="Current address" value={v('current_address')} />
          </Group>
          <Group title="Professional">
            <Field label="Qualification" value={v('highest_qualification')} />
            <Field label="Specialization" value={v('specialization')} />
            <Field label="University" value={[v('university_name'), v('passing_year')].filter(Boolean).join(', ')} />
            <Field label="Experience" value={v('total_experience') !== null ? `${String(v('total_experience'))} years` : ''} />
            <Field label="Previous school" value={[v('previous_school'), v('previous_designation')].filter(Boolean).join(' · ')} />
            <Field label="Released on" value={formatDate(v('previous_school_release_date') as string)} />
          </Group>
        </div>
      )}
      {tab === 'documents' && <Documents teacher={t} />}
      {tab === 'salary' && <TeacherSalaryTab teacher={t} schoolId={schoolId} />}
      {tab === 'leave' && <Leave teacher={t} />}
      {tab === 'account' && (
        <Card>
          <CardHeader icon={<KeyRound className="h-5 w-5" />} title="Account" />
          <CardBody className="space-y-3">
            {t.user ? (
              <>
                <dl className="grid gap-3 sm:grid-cols-3">
                  <Field label="Username" value={t.username} />
                  <Field label="Login" value={t.is_active ? 'Enabled' : 'Disabled (inactive profile)'} />
                  <Field label="PAN card" value={v('pan_card') ? 'Uploaded' : 'Not uploaded'} />
                </dl>
                {can('auth/password/admin-reset/') && (
                  <Link to="/users/password-reset" className="text-sm text-primary-600 hover:underline">
                    Reset this teacher's password
                  </Link>
                )}
              </>
            ) : (
              <Alert tone="warning">This teacher has no login yet. Edit the profile and fill in a username and password to create one.</Alert>
            )}
          </CardBody>
        </Card>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this teacher?"
        message="The profile and its login are deleted permanently. To keep the history, mark the teacher inactive instead (Edit)."
        confirmLabel="Delete"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          try {
            await teachersApi.remove(t.id);
            toast.success('Teacher deleted');
            navigate('/teachers', { replace: true });
          } catch (err) {
            toast.error('Could not delete', errorMessage(err));
            setConfirmDelete(false);
          }
        }}
      />
    </>
  );
}

const DOCS: Array<{ key: keyof Omit<TeacherDocuments, 'teacher_id'>; label: string; accept: string }> = [
  { key: 'aadhar_card', label: 'Aadhaar card', accept: 'image/*' },
  { key: 'degree_certificate', label: 'Degree certificate', accept: 'image/*' },
  { key: 'character_certificate', label: 'Character certificate', accept: 'image/*' },
  { key: 'last_six_months_bank_statements', label: 'Bank statements (6 months)', accept: '.pdf,application/pdf' },
  { key: 'last_three_months_payment_slips', label: 'Payment slips (3 months)', accept: '.pdf,application/pdf' },
];

function Documents({ teacher }: { teacher: Teacher }) {
  const toast = useToast();
  const { can } = usePermissions();
  const docs = useAsync(() => teachersApi.documents(teacher.id), [teacher.id]);
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [busy, setBusy] = useState(false);
  const canUpload = can('teacher_profile/teacher_document_upload/');
  const chosen = Object.entries(files).filter((e): e is [string, File] => e[1] instanceof File);

  if (docs.loading) return <PageLoader />;
  if (docs.error) return <ErrorState message={docs.error} onRetry={docs.reload} />;

  return (
    <Card>
      <CardHeader icon={<FileText className="h-5 w-5" />} title="Documents" description="Certificates are images; bank statements and payment slips must be PDF." />
      <CardBody className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          {DOCS.map((d) => {
            const url = mediaUrl(docs.data?.[d.key]);
            return (
              <FormField key={d.key} label={d.label}>
                {canUpload ? (
                  <FileInput
                    value={files[d.key] ?? null}
                    onChange={(f) => setFiles((prev) => ({ ...prev, [d.key]: f }))}
                    currentUrl={url}
                    accept={d.accept}
                    onError={(m) => toast.error(m)}
                  />
                ) : url ? (
                  <a href={url} target="_blank" rel="noreferrer" className="text-sm text-primary-600 hover:underline">
                    Open
                  </a>
                ) : (
                  <p className="text-sm text-slate-400">Not uploaded</p>
                )}
              </FormField>
            );
          })}
        </div>
        {canUpload && (
          <Button
            leftIcon={<Upload className="h-4 w-4" />}
            loading={busy}
            disabled={chosen.length === 0}
            onClick={async () => {
              setBusy(true);
              try {
                await teachersApi.uploadDocuments(teacher.id, Object.fromEntries(chosen));
                toast.success('Documents uploaded');
                setFiles({});
                docs.reload();
              } catch (err) {
                toast.error('Upload failed', errorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            Upload {chosen.length > 0 ? chosen.length : ''} file(s)
          </Button>
        )}
      </CardBody>
    </Card>
  );
}

function Leave({ teacher }: { teacher: Teacher }) {
  const history = useAsync(() => teachersApi.leaveHistory(teacher.id), [teacher.id]);
  const balance = [
    { label: 'Sick leave', value: teacher.no_sick_leave },
    { label: 'Casual leave', value: teacher.no_casual_leave },
    { label: 'Paid leave', value: teacher.no_paid_leave },
  ];
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        {balance.map((b) => (
          <Card key={b.label}>
            <CardBody>
              <p className="text-xs font-medium text-slate-500">{b.label}</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{b.value ?? 0}</p>
              <p className="text-xs text-slate-500">days left</p>
            </CardBody>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader icon={<CalendarDays className="h-5 w-5" />} title="Leave history" description="Opening and closing balance of each academic year (set by the year rollover)." />
        <DataTable
          columns={[
            { key: 'academic_year', header: 'Year' },
            { key: 'sick', header: 'Sick', render: (r) => `${r.opening_sick_leave} → ${r.closing_sick_leave ?? 'open'}` },
            { key: 'casual', header: 'Casual', render: (r) => `${r.opening_casual_leave} → ${r.closing_casual_leave ?? 'open'}` },
            { key: 'paid', header: 'Paid', render: (r) => `${r.opening_paid_leave} → ${r.closing_paid_leave ?? 'open'}` },
          ]}
          rows={history.data ?? []}
          rowKey={(r) => r.id}
          loading={history.loading}
          error={history.error}
          onRetry={history.reload}
          emptyTitle="No yearly leave records yet"
        />
      </Card>
    </div>
  );
}
