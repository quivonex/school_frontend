import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { Download, FileText, History, IdCard, KeyRound, Pencil, QrCode, RefreshCw, User } from 'lucide-react';
import { studentName, studentsApi, type Student } from '@/api/students';
import { fetchImageUrl } from '@/api/pdf';
import { errorMessage } from '@/api/errors';
import { Alert, Badge, Button, Card, CardBody, CardHeader, ErrorState, FormField, Modal, PageHeader, PageLoader, Textarea, useToast } from '@/components/ui';
import { DataTable } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate, formatDateTime, humanize } from '@/utils/format';
import { cn } from '@/utils/cn';
import { Photo, StudentTabs } from './StudentTabs';

type Tab = 'profile' | 'history' | 'certificates' | 'id';

export function StudentDetailPage() {
  return <RequireSchool>{(schoolId) => <StudentDetail schoolId={schoolId} />}</RequireSchool>;
}

function Field({ label, value }: { label: string; value: unknown }) {
  const text = value === null || value === undefined || value === '' ? null : typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value);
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

/** Full student profile with class history, certificates (PDF) and QR / barcode. */
function StudentDetail({ schoolId }: { schoolId: number }) {
  const { id } = useParams();
  const { can } = usePermissions();
  const query = useAsync(async () => (await studentsApi.get(Number(id), schoolId)).data, [id, schoolId]);
  const [tab, setTab] = useState<Tab>('profile');
  const s = query.data;
  useDocumentTitle(s ? studentName(s) : 'Student');

  if (query.loading) return <PageLoader />;
  if (query.error || !s) return <ErrorState message={query.error ?? 'Student not found.'} onRetry={query.reload} />;

  const tabs: Array<{ key: Tab; label: string; icon: ReactNode; show: boolean }> = [
    { key: 'profile', label: 'Profile', icon: <User className="h-4 w-4" />, show: true },
    { key: 'history', label: 'Class history', icon: <History className="h-4 w-4" />, show: can('student_prof/enrollment_history/') },
    { key: 'certificates', label: 'Certificates', icon: <FileText className="h-4 w-4" />, show: can('student_prof/generate-bonafide/') || can('student_prof/generate-TC/') },
    { key: 'id', label: 'QR & barcode', icon: <QrCode className="h-4 w-4" />, show: can('student_prof/generate_student_qr/') },
  ];

  const v = (key: string) => s[key];

  return (
    <>
      <PageHeader
        title={studentName(s)}
        description={`Class ${s.standard} - ${s.division}${s.roll_number ? ` · Roll ${s.roll_number}` : ''} · ID ${s.id}`}
        actions={
          can('student_prof/student_update/') && (
            <Link to={`/students/${s.id}/edit`}>
              <Button leftIcon={<Pencil className="h-4 w-4" />}>Edit</Button>
            </Link>
          )
        }
      />
      <StudentTabs />

      <Card className="mb-5">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <Photo src={s.student_photo} name={studentName(s)} size="h-16 w-16" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={s.is_active ? 'success' : 'neutral'}>{s.is_active ? 'Active' : 'Inactive'}</Badge>
              <Badge tone="primary">{s.academic_year || 'Year not set'}</Badge>
              {s.class_teacher_name && <Badge>Class teacher: {String(s.class_teacher_name)}</Badge>}
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Parent: {String(v('parent_full_name') || '-')} · {String(v('parent_mobile') || '')}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
            <p className="text-xs font-medium text-slate-500">Login</p>
            {s.user ? (
              <p className="flex items-center gap-1.5 text-slate-800">
                <KeyRound className="h-3.5 w-3.5 text-emerald-600" /> {String(s.username ?? 'Has a login')}
              </p>
            ) : (
              <p className="text-amber-700">No login yet</p>
            )}
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 scrollbar-thin" role="tablist">
          {tabs
            .filter((t) => t.show)
            .map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  'flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium',
                  tab === t.key ? 'border-primary-600 text-primary-700' : 'border-transparent text-slate-500 hover:text-slate-800',
                )}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
        </div>
      </Card>

      {tab === 'profile' && (
        <div className="space-y-5">
          <Group title="Personal">
            <Field label="Gender" value={v('gender')} />
            <Field label="Date of birth" value={formatDate(v('date_of_birth') as string)} />
            <Field label="Place of birth" value={v('birth_place')} />
            <Field label="Blood group" value={v('blood_group')} />
            <Field label="Nationality" value={v('nationality')} />
            <Field label="Mother tongue" value={v('mother_tongue')} />
            <Field label="Religion" value={v('religion')} />
            <Field label="Caste" value={v('caste')} />
            <Field label="Category" value={v('category')} />
            <Field label="Aadhaar" value={v('aadhar_card_number')} />
            <Field label="Saral ID" value={v('saral_id')} />
            <Field label="Disability" value={v('disability') === 'Yes' ? `Yes: ${String(v('type_of_disability') || '')}` : v('disability')} />
          </Group>
          <Group title="Parents & guardian">
            <Field label="Father / parent" value={v('parent_full_name')} />
            <Field label="Mother" value={v('mother_full_name')} />
            <Field label="Parent mobile" value={v('parent_mobile')} />
            <Field label="Parent e-mail" value={v('parent_email')} />
            <Field label="Occupation" value={v('parent_occupation')} />
            <Field label="Education" value={v('parent_education')} />
            <Field label="Annual income" value={v('annual_income')} />
            <Field label="Guardian" value={[v('guardian_full_name'), v('guardian_relation')].filter(Boolean).join(' · ')} />
            <Field label="Guardian mobile" value={v('guardian_mobile')} />
            <Field label="Address" value={[v('parent_address'), v('state'), v('pin_code')].filter(Boolean).join(', ')} />
          </Group>
          <Group title="Academic">
            <Field label="Register no." value={v('register_no')} />
            <Field label="Admission date" value={formatDate(v('admission_date') as string)} />
            <Field label="APAAR ID" value={v('appar_id')} />
            <Field label="PEN" value={v('PEN_no')} />
            <Field label="U-DISE" value={v('u_dise')} />
            <Field label="Student ID no." value={v('student_id_no')} />
            <Field label="RTE number" value={v('rte_number')} />
            <Field label="Previous school" value={[v('last_school_name'), v('last_standard')].filter(Boolean).join(' · ')} />
            <Field label="Study status" value={v('study_status')} />
            <Field label="Left school on" value={formatDate(v('school_left_date') as string)} />
            <Field label="TC issued on" value={formatDate(v('tc_issue_date') as string)} />
            <Field label="Reason for leaving" value={v('reason_left_school')} />
          </Group>
          <Group title="Documents">
            {(['birth_certificate', 'medical_certificate'] as const).map((key) => (
              <div key={key}>
                <dt className="text-xs font-medium text-slate-500">{humanize(key)}</dt>
                <dd className="mt-0.5 text-sm">
                  {v(key) ? (
                    <a href={String(v(key))} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline">
                      Open
                    </a>
                  ) : (
                    <span className="text-slate-400">Not uploaded</span>
                  )}
                </dd>
              </div>
            ))}
          </Group>
        </div>
      )}
      {tab === 'history' && <EnrollmentHistory studentId={s.id} />}
      {tab === 'certificates' && <Certificates student={s} />}
      {tab === 'id' && <QrAndBarcode student={s} />}
    </>
  );
}

function EnrollmentHistory({ studentId }: { studentId: number }) {
  const { data, loading, error, reload } = useAsync(() => studentsApi.enrollmentHistory(studentId), [studentId]);
  const tone = (status: string) => (status === 'PROMOTED' ? 'success' : status === 'DETAINED' ? 'warning' : status === 'LEFT' ? 'danger' : 'primary');
  return (
    <Card>
      <CardHeader icon={<History className="h-5 w-5" />} title="Class history" description="One row per academic year, newest first." />
      <DataTable
        columns={[
          { key: 'academic_year', header: 'Year' },
          { key: 'class', header: 'Class', render: (r) => `${r.standard} - ${r.division}` },
          { key: 'roll_number', header: 'Roll' },
          { key: 'status', header: 'Status', render: (r) => <Badge tone={tone(r.status)}>{humanize(r.status)}</Badge> },
          { key: 'remarks', header: 'Remarks', hideOnMobile: true },
          { key: 'created_at', header: 'Recorded', render: (r) => formatDateTime(r.created_at), hideOnMobile: true },
        ]}
        rows={data ?? []}
        rowKey={(r) => r.id}
        loading={loading}
        error={error}
        onRetry={reload}
        emptyTitle="No class history yet"
      />
    </Card>
  );
}

function Certificates({ student }: { student: Student }) {
  const toast = useToast();
  const { can } = usePermissions();
  const [bonafideOpen, setBonafideOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (key: string, action: () => Promise<void>, done: string) => {
    setBusy(key);
    try {
      await action();
      toast.success(done);
      return true;
    } catch (err) {
      toast.error('Could not create the PDF', errorMessage(err));
      return false;
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {can('student_prof/generate-bonafide/') && (
        <Card>
          <CardHeader icon={<FileText className="h-5 w-5" />} title="Bonafide certificate" description="Each issue is recorded in the bonafide register." />
          <CardBody>
            <Button leftIcon={<Download className="h-4 w-4" />} onClick={() => setBonafideOpen(true)}>
              Generate bonafide
            </Button>
          </CardBody>
        </Card>
      )}
      {can('student_prof/generate-TC/') && (
        <Card>
          <CardHeader icon={<IdCard className="h-5 w-5" />} title="Transfer certificate" description="Uses the leaving details on the profile (left on, reason, TC date)." />
          <CardBody className="space-y-3">
            {!student.school_left_date && <Alert tone="warning">Fill in "Left school on" and the reason on the profile before issuing a TC.</Alert>}
            <Button
              variant="outline"
              loading={busy === 'tc'}
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => run('tc', () => studentsApi.transferCertificatePdf(student.id), 'Transfer certificate downloaded')}
            >
              Download TC (PDF)
            </Button>
          </CardBody>
        </Card>
      )}
      <Modal
        open={bonafideOpen}
        onClose={() => setBonafideOpen(false)}
        busy={busy === 'bonafide'}
        title="Bonafide certificate"
        description={studentName(student)}
        footer={
          <>
            <Button variant="outline" onClick={() => setBonafideOpen(false)} disabled={busy === 'bonafide'}>
              Cancel
            </Button>
            <Button
              loading={busy === 'bonafide'}
              disabled={!reason.trim()}
              leftIcon={<Download className="h-4 w-4" />}
              onClick={async () => {
                if (await run('bonafide', () => studentsApi.bonafidePdf(student.id, reason.trim()), 'Bonafide certificate downloaded')) {
                  setBonafideOpen(false);
                  setReason('');
                }
              }}
            >
              Generate PDF
            </Button>
          </>
        }
      >
        <FormField label="Reason" required hint="Printed on the certificate, e.g. 'Scholarship application'.">
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} data-autofocus />
        </FormField>
      </Modal>
    </div>
  );
}

function QrAndBarcode({ student }: { student: Student }) {
  const toast = useToast();
  const [qr, setQr] = useState<string | null>((student.qr_code as string | null) ?? null);
  const [barcode, setBarcode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let url: string | null = null;
    if (!student.roll_number) return;
    fetchImageUrl('student_prof/generate_student_br/', { student_id: student.id })
      .then((u) => {
        url = u;
        setBarcode(u);
      })
      .catch(() => setBarcode(null));
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [student.id, student.roll_number]);

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Card>
        <CardHeader
          icon={<QrCode className="h-5 w-5" />}
          title="QR code"
          description="Student ID, roll number, name and class."
          actions={
            <Button
              size="sm"
              variant="outline"
              loading={busy}
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={async () => {
                setBusy(true);
                try {
                  const result = await studentsApi.generateQr(student.id);
                  setQr(`${result.data.qr_code_url ?? (result.raw as { qr_code_url?: string }).qr_code_url}?t=${Date.now()}`);
                  toast.success('QR code generated');
                } catch (err) {
                  toast.error('Could not generate the QR code', errorMessage(err));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {qr ? 'Regenerate' : 'Generate'}
            </Button>
          }
        />
        <CardBody className="flex justify-center">
          {qr ? <img src={qr} alt="Student QR code" className="h-48 w-48 rounded-lg border border-slate-200" /> : <p className="py-10 text-sm text-slate-500">No QR code yet.</p>}
        </CardBody>
      </Card>
      <Card>
        <CardHeader icon={<IdCard className="h-5 w-5" />} title="Barcode" description="Code 128 of the roll number." />
        <CardBody className="flex justify-center">
          {!student.roll_number ? (
            <p className="py-10 text-sm text-slate-500">Assign a roll number first.</p>
          ) : barcode ? (
            <img src={barcode} alt="Roll number barcode" className="max-h-40 rounded-lg border border-slate-200 bg-white p-2" />
          ) : (
            <p className="py-10 text-sm text-slate-500">Barcode not available.</p>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
