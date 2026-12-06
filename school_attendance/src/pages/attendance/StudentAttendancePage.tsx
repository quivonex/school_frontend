import { useMemo, useState } from 'react';
import { Camera, CircleCheck, CircleX, Clock, Users } from 'lucide-react';
import { attendanceApi, type PhotoMarkResult } from '@/api/attendance';
import { leaveApi } from '@/api/leave';
import { studentName, studentsApi } from '@/api/students';
import { errorMessage } from '@/api/errors';
import { Alert, Badge, Button, Card, CardHeader, Combobox, EmptyState, FormField, Input, Modal, PageHeader, useToast } from '@/components/ui';
import { DataTable } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useMyStudent } from '@/hooks/useAcademics';
import { useAcademicYears, useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { mediaUrl } from '@/utils/media';
import { Photo } from '@/pages/students/StudentTabs';
import { recordStatus, todayIso } from './attendanceCodes';
import { StudentAttendanceTabs, SummaryCards } from './AttendanceBits';
import { CameraCapture } from './CameraCapture';
import { MyAttendance } from './MyAttendance';

export function StudentAttendancePage() {
  useDocumentTitle('Student attendance');
  const me = useMyStudent();
  return <RequireSchool>{(schoolId) => (me.isStudent ? <MyAttendance schoolId={schoolId} /> : <DailyAttendance schoolId={schoolId} />)}</RequireSchool>;
}

const time = (t: string | null) => (t ? t.replace(/^\d{4}-\d{2}-\d{2}\s+/, '').slice(0, 5) : '-');

/**
 * A class on one day: every student with the in / out time recorded by the face-recognition
 * attendance. Present = in and out recorded (the backend's rule for reports).
 */
function DailyAttendance({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const years = useAcademicYears(schoolId);
  const classrooms = useClassrooms(schoolId);
  const [year, setYear] = useState('');
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [marking, setMarking] = useState(false);
  const activeYear = year || years.current;
  const room = classrooms.find(Number(classId) || null);
  const today = todayIso();

  const students = useAsync(
    async () => (room ? (await studentsApi.byClass(schoolId, room.standard, room.division)).filter((s) => s.is_active && (!s.academic_year || s.academic_year === room.academic_year)) : []),
    [schoolId, room?.id],
  );
  const records = useAsync(
    async () => (room && date ? ((await attendanceApi.filterStudentRecords({ school: schoolId, date, standard: room.standard, division: room.division })).data ?? []) : []),
    [schoolId, room?.id, date],
  );
  const holidays = useAsync(() => leaveApi.holidays(schoolId), [schoolId]);
  const holiday = (holidays.data ?? []).find((h) => h.paid_holiday && h.from_date && h.to_date && h.from_date <= date && date <= h.to_date);
  const isSunday = date ? new Date(`${date}T00:00:00`).getDay() === 0 : false;

  const rows = useMemo(() => {
    const byStudent = new Map((records.data ?? []).map((r) => [r.student, r]));
    return (students.data ?? [])
      .map((s) => ({ ...s, record: byStudent.get(s.id) ?? null, status: recordStatus(byStudent.get(s.id)) }))
      .sort((a, b) => String(a.roll_number).localeCompare(String(b.roll_number), 'en', { numeric: true }));
  }, [students.data, records.data]);
  const count = (st: string) => rows.filter((r) => r.status === st).length;

  return (
    <>
      <PageHeader
        title="Student attendance"
        description="Attendance is recorded from class photos (face recognition). A student is present when both the in-time and out-time are recorded."
        actions={
          can('student_attendance/mark_attendance/') && (
            <Button leftIcon={<Camera className="h-4 w-4" />} onClick={() => setMarking(true)}>
              Mark with class photo
            </Button>
          )
        }
      />
      <StudentAttendanceTabs />
      <Card className="mb-5">
        <div className="grid gap-4 p-4 sm:grid-cols-3">
          <FormField label="Academic year">
            <Combobox
              value={activeYear}
              onChange={(v) => {
                setYear(v);
                setClassId('');
              }}
              options={years.options.length ? years.options : classrooms.yearOptions}
            />
          </FormField>
          <FormField label="Class">
            <Combobox value={classId} onChange={setClassId} options={classrooms.classroomOptions(activeYear || undefined)} loading={classrooms.loading} />
          </FormField>
          <FormField label="Date">
            <Input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
          </FormField>
        </div>
      </Card>

      {!room ? (
        <Card>
          <EmptyState icon={<Users className="h-6 w-6" />} title="Choose a class" description="Pick the academic year, class and date." />
        </Card>
      ) : (
        <>
          {(holiday || isSunday) && (
            <Alert tone="info" className="mb-4">
              {holiday ? `${holiday.festival} (holiday)` : 'Sunday (weekly off)'}: reports do not count this day.
            </Alert>
          )}
          <SummaryCards
            items={[
              { label: 'Students', value: students.loading ? '…' : rows.length, icon: <Users className="h-5 w-5" /> },
              { label: 'Present', value: count('present'), tone: 'emerald', icon: <CircleCheck className="h-5 w-5" />, hint: 'In and out recorded' },
              { label: 'In only', value: count('in_only'), tone: 'amber', icon: <Clock className="h-5 w-5" />, hint: 'No out-time yet' },
              { label: 'Absent', value: count('absent'), tone: 'rose', icon: <CircleX className="h-5 w-5" /> },
            ]}
          />
          <Card>
            <CardHeader title={`Class ${room.standard} - ${room.division}`} description={new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
            <DataTable
              columns={[
                { key: 'roll_number', header: 'Roll', sortValue: (r) => r.roll_number },
                {
                  key: 'name',
                  header: 'Student',
                  sortValue: (r) => studentName(r),
                  render: (r) => (
                    <div className="flex min-w-0 items-center gap-3">
                      <Photo src={mediaUrl(r.student_photo)} name={studentName(r)} />
                      <span className="truncate font-medium text-slate-900">{studentName(r)}</span>
                    </div>
                  ),
                },
                { key: 'in', header: 'In', render: (r) => time(r.record?.in_time ?? null) },
                { key: 'out', header: 'Out', render: (r) => time(r.record?.out_time ?? null) },
                {
                  key: 'status',
                  header: 'Status',
                  sortValue: (r) => r.status,
                  render: (r) =>
                    r.status === 'present' ? <Badge tone="success">Present</Badge> : r.status === 'in_only' ? <Badge tone="warning">In only</Badge> : <Badge tone="danger">Absent</Badge>,
                },
              ]}
              rows={rows}
              rowKey={(r) => r.id}
              loading={students.loading || records.loading}
              error={students.error ?? records.error}
              onRetry={() => (students.reload(), records.reload())}
              emptyTitle="No active students in this class"
            />
          </Card>
        </>
      )}

      <PhotoMarkModal
        open={marking}
        schoolId={schoolId}
        onClose={() => setMarking(false)}
        onDone={() => {
          if (date === today) records.reload();
        }}
      />
    </>
  );
}

/**
 * Upload a class photo for today's attendance. The first photo records the in-time; a later photo
 * (over a minute after) records the out-time. Nothing is marked by hand.
 */
function PhotoMarkModal({ open, schoolId, onClose, onDone }: { open: boolean; schoolId: number; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PhotoMarkResult | null>(null);

  const close = () => {
    if (busy) return;
    setPhoto(null);
    setResult(null);
    setError(null);
    onClose();
  };

  const send = async () => {
    if (!photo || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await attendanceApi.markByPhoto(schoolId, photo);
      setResult(res);
      toast.success('Photo processed', `${res.present_students?.length ?? 0} student(s) recognised.`);
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      busy={busy}
      size="lg"
      title="Mark attendance with a class photo"
      description="Today only. Faces are matched with the students' profile photos."
      footer={
        result ? (
          <Button onClick={close}>Done</Button>
        ) : (
          <>
            <Button variant="outline" onClick={close} disabled={busy}>
              Cancel
            </Button>
            <Button loading={busy} disabled={!photo} onClick={send}>
              Upload and mark
            </Button>
          </>
        )
      }
    >
      {result ? (
        <div className="space-y-3">
          <Alert tone="success">{result.message}</Alert>
          <DataTable
            columns={[
              { key: 'roll_number', header: 'Roll' },
              { key: 'name', header: 'Student' },
              { key: 'in_time', header: 'In', render: (r) => time(r.in_time) },
              { key: 'out_time', header: 'Out', render: (r) => time(r.out_time) },
            ]}
            rows={result.present_students ?? []}
            rowKey={(r) => r.id}
            emptyTitle="No student recognised"
          />
          <p className="text-xs text-slate-500">Students without a profile photo, or not facing the camera, cannot be recognised.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {error && <Alert tone="danger">{error}</Alert>}
          <CameraCapture value={photo} onChange={setPhoto} facing="environment" label="class photo" />
        </div>
      )}
    </Modal>
  );
}
