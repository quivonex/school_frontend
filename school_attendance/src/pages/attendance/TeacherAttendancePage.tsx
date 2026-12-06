import { useState } from 'react';
import { Clock, LogIn, LogOut, MapPin, ScanFace } from 'lucide-react';
import { attendanceApi, type TeacherAttendanceRecord } from '@/api/attendance';
import { errorMessage } from '@/api/errors';
import { Alert, Badge, Button, Card, CardBody, CardHeader, Checkbox, Combobox, EmptyState, ErrorState, FormField, Modal, PageHeader, PageLoader, useToast } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useMyTeacherId } from '@/hooks/useAcademics';
import { useTeacherNames } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { TeacherAttendanceTabs } from './AttendanceBits';
import { CameraCapture } from './CameraCapture';
import { clock12, todayIso } from './attendanceCodes';
import { readLocation } from './devicePermissions';
import { TeacherDaily } from './TeacherAttendanceDailyPage';

export function TeacherAttendancePage() {
  useDocumentTitle('Teacher attendance');
  const { role } = usePermissions();
  return <RequireSchool>{(schoolId) => (role === 'STAFF' ? <TeacherDaily schoolId={schoolId} /> : <CheckInOut schoolId={schoolId} />)}</RequireSchool>;
}

/**
 * Check-in and check-out for today. The backend compares the selfie with the teacher's profile
 * photo and uses its own clock for the check-in time; nothing is recorded unless it accepts.
 * A teacher marks their own attendance; an admin can mark it for a teacher at the office.
 */
function CheckInOut({ schoolId }: { schoolId: number }) {
  const myTeacherId = useMyTeacherId();
  const teachers = useTeacherNames(myTeacherId ? null : schoolId);
  const [picked, setPicked] = useState('');
  const teacherId = myTeacherId ?? (Number(picked) || null);
  const today = todayIso();
  const day = useAsync(async () => (teacherId ? attendanceApi.teacherDay(teacherId, today) : null), [teacherId, today]);
  const [action, setAction] = useState<'in' | 'out' | null>(null);
  const r = day.data;

  return (
    <>
      <PageHeader title="Teacher attendance" description="Check in and out with a selfie. It is compared with the profile photo by the server." />
      <TeacherAttendanceTabs />
      {!myTeacherId && (
        <Card className="mb-5">
          <CardBody className="sm:max-w-md">
            <FormField label="Teacher" hint="Mark attendance for a teacher at the office (their face must match their profile photo).">
              <Combobox value={picked} onChange={setPicked} options={teachers.options} loading={teachers.loading} />
            </FormField>
          </CardBody>
        </Card>
      )}
      {!teacherId ? (
        <Card>
          <EmptyState icon={<ScanFace className="h-6 w-6" />} title="Choose a teacher" />
        </Card>
      ) : day.loading ? (
        <PageLoader />
      ) : day.error ? (
        <ErrorState message={day.error} onRetry={day.reload} />
      ) : (
        <Card className="max-w-2xl">
          <CardHeader
            icon={<Clock className="h-5 w-5" />}
            title={myTeacherId ? 'Today' : `${teachers.name(teacherId)} · today`}
            description={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            actions={
              !r?.in_time ? <Badge tone="danger">Not checked in</Badge> : r.out_time ? <Badge tone="success">Present</Badge> : <Badge tone="warning">Checked in</Badge>
            }
          />
          <CardBody className="space-y-4">
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-slate-500">Check-in</dt>
                <dd className="text-lg font-semibold text-slate-900">{r?.in_time ?? '-'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Check-out</dt>
                <dd className="text-lg font-semibold text-slate-900">{r?.out_time ?? '-'}</dd>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <dt className="text-xs text-slate-500">Location</dt>
                <dd className="truncate text-sm text-slate-700">{r?.location || '-'}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2">
              {!r?.in_time && (
                <Button leftIcon={<LogIn className="h-4 w-4" />} onClick={() => setAction('in')}>
                  Check in
                </Button>
              )}
              {r?.in_time && !r.out_time && (
                <Button leftIcon={<LogOut className="h-4 w-4" />} onClick={() => setAction('out')}>
                  Check out
                </Button>
              )}
              {r?.out_time && <p className="text-sm text-slate-500">Attendance for today is complete.</p>}
            </div>
          </CardBody>
        </Card>
      )}
      {teacherId && (
        <SelfieModal
          action={action}
          schoolId={schoolId}
          teacherId={teacherId}
          sendUser={!myTeacherId}
          onClose={() => setAction(null)}
          onDone={(rec) => {
            setAction(null);
            if (rec) day.reload();
          }}
        />
      )}
    </>
  );
}

function SelfieModal({
  action,
  schoolId,
  teacherId,
  sendUser,
  onClose,
  onDone,
}: {
  action: 'in' | 'out' | null;
  schoolId: number;
  teacherId: number;
  sendUser: boolean;
  onClose: () => void;
  onDone: (rec: TeacherAttendanceRecord | null) => void;
}) {
  const toast = useToast();
  const [photo, setPhoto] = useState<File | null>(null);
  const [withLocation, setWithLocation] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locationNote, setLocationNote] = useState<string | null>(null);

  const reset = () => {
    setPhoto(null);
    setError(null);
    setLocationNote(null);
  };

  const submit = async () => {
    if (!photo || busy || !action) return;
    setBusy(true);
    setError(null);
    try {
      const date = todayIso();
      const user = sendUser ? { user: teacherId } : {};
      if (action === 'in') {
        let location: string | undefined;
        if (withLocation) {
          try {
            location = await readLocation();
          } catch (err) {
            // The backend does not require a location; continue and tell the user.
            setLocationNote((err as Error).message);
          }
        }
        const res = await attendanceApi.checkIn({ school: schoolId, date, photo, ...user, ...(location ? { location } : {}) });
        toast.success('Checked in', res.message);
        reset();
        onDone(res.data);
      } else {
        const res = await attendanceApi.checkOut({ school: schoolId, date, out_photo: photo, out_time: clock12(), ...user });
        toast.success('Checked out', res.message);
        reset();
        onDone(res.data);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={action !== null}
      onClose={() => {
        if (busy) return;
        reset();
        onClose();
      }}
      busy={busy}
      title={action === 'in' ? 'Check in' : 'Check out'}
      description="Take a clear selfie facing the camera."
      footer={
        <>
          <Button
            variant="outline"
            onClick={() => {
              reset();
              onClose();
            }}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button loading={busy} disabled={!photo} onClick={submit}>
            {action === 'in' ? 'Check in' : 'Check out'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <Alert tone="danger">{error}</Alert>}
        {locationNote && <Alert tone="warning">{locationNote}</Alert>}
        <CameraCapture value={photo} onChange={setPhoto} facing="user" label="selfie" />
        {action === 'in' && (
          <Checkbox
            label={
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> Add my location
              </span>
            }
            description="The browser asks for permission. It is saved with the attendance; it is not checked by the server."
            checked={withLocation}
            onChange={(e) => setWithLocation(e.target.checked)}
          />
        )}
      </div>
    </Modal>
  );
}
