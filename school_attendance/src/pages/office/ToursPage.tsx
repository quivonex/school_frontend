import { useState } from 'react';
import { Undo2 } from 'lucide-react';
import { TOUR_ROLES, nowHHMM, officeApi, type StaffTour } from '@/api/office';
import { errorMessage } from '@/api/errors';
import { Badge, Button, useToast } from '@/components/ui';
import { CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useMyTeacherId } from '@/hooks/useAcademics';
import { useTeacherNames } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/utils/format';
import { todayIso } from '../attendance/attendanceCodes';
import { OfficeTabs } from './OfficeBits';

export function ToursPage() {
  useDocumentTitle('Staff tours');
  return <RequireSchool>{(schoolId) => <Tours schoolId={schoolId} />}</RequireSchool>;
}

const hm = (t: string | null) => (t ? t.slice(0, 5) : '');

/** Official trips of staff (out time, expected and actual return). Teachers see and record their own. */
function Tours({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const myTeacherId = useMyTeacherId();
  const teachers = useTeacherNames(schoolId);
  const [busyId, setBusyId] = useState<number | null>(null);

  const markReturned = async (t: StaffTour, reload: () => void) => {
    setBusyId(t.id);
    try {
      await officeApi.updateTour({ id: t.id, school: schoolId, teacher: t.teacher, actual_return_time: nowHHMM() });
      toast.success('Return recorded');
      reload();
    } catch (err) {
      toast.error('Could not save', errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <CrudPage<StaffTour>
      title="Staff tours"
      description="Official trips of teachers and staff: where, why, and when they are back."
      noun="tour"
      deps={[schoolId, myTeacherId]}
      load={() => (myTeacherId ? officeApi.teacherTours(schoolId, myTeacherId) : officeApi.tours(schoolId))}
      rowKey={(t) => t.id}
      sort={(a, b) => b.tour_date.localeCompare(a.tour_date)}
      searchText={(t) => `${t.full_name ?? ''} ${teachers.name(t.teacher)} ${t.location} ${t.purpose_of_tour}`}
      intro={<OfficeTabs />}
      columns={[
        { key: 'who', header: 'Staff', render: (t) => <span className="font-medium text-slate-900">{t.full_name || teachers.name(t.teacher)}</span>, sortValue: (t) => t.full_name ?? '' },
        { key: 'location', header: 'Place' },
        { key: 'purpose_of_tour', header: 'Purpose', hideOnMobile: true, render: (t) => <span className="line-clamp-2">{t.purpose_of_tour}</span> },
        { key: 'tour_date', header: 'Date', sortValue: (t) => t.tour_date, render: (t) => formatDate(t.tour_date) },
        { key: 'times', header: 'Out / expected / back', render: (t) => `${hm(t.time_out)} · ${hm(t.expected_return_time)} · ${hm(t.actual_return_time) || '…'}` },
        {
          key: 'state',
          header: 'Status',
          render: (t) =>
            t.actual_return_time ? <Badge tone="success">Returned</Badge> : t.tour_date < todayIso() ? <Badge tone="danger">Return not recorded</Badge> : <Badge tone="warning">Out</Badge>,
        },
      ]}
      fields={() => [
        { name: 'teacher', label: 'Teacher / staff', type: 'combobox', required: true, options: teachers.options, hidden: !!myTeacherId, wide: true },
        { name: 'role', label: 'Role', type: 'select', required: true, options: TOUR_ROLES.map((r) => ({ value: r, label: r === 'Admin' ? 'Admin staff' : r })) },
        { name: 'contact_number', label: 'Contact during the trip', inputMode: 'tel' },
        { name: 'location', label: 'Place (city / office)', required: true, maxLength: 255 },
        { name: 'tour_date', label: 'Date', type: 'date', required: true },
        { name: 'time_out', label: 'Leaves at', type: 'time', required: true },
        { name: 'expected_return_time', label: 'Expected back at', type: 'time', required: true },
        { name: 'actual_return_time', label: 'Actually back at', type: 'time' },
        { name: 'vehicle_details', label: 'Vehicle / driver', maxLength: 255 },
        { name: 'purpose_of_tour', label: 'Purpose', type: 'textarea', required: true, wide: true },
        { name: 'remarks', label: 'Remarks', type: 'textarea', wide: true },
      ]}
      toValues={(t) => ({
        teacher: t ? String(t.teacher) : myTeacherId ? String(myTeacherId) : '',
        role: t?.role ?? 'Teacher',
        contact_number: t?.contact_number ?? '',
        location: t?.location ?? '',
        tour_date: t?.tour_date ?? todayIso(),
        time_out: hm(t?.time_out ?? null),
        expected_return_time: hm(t?.expected_return_time ?? null),
        actual_return_time: hm(t?.actual_return_time ?? null),
        vehicle_details: t?.vehicle_details ?? '',
        purpose_of_tour: t?.purpose_of_tour ?? '',
        remarks: t?.remarks ?? '',
      })}
      create={can('school/tour-create/') ? (v) => officeApi.createTour({ school: schoolId, ...toTour(v, myTeacherId, teachers.name) }) : undefined}
      update={can('school/tour-update/') ? (row, v) => officeApi.updateTour({ id: row.id, school: schoolId, ...toTour(v, myTeacherId, teachers.name) }) : undefined}
      rowActions={(t, reload) =>
        can('school/tour-update/') &&
        !t.actual_return_time && (
          <Button size="sm" variant="outline" leftIcon={<Undo2 className="h-4 w-4" />} loading={busyId === t.id} disabled={busyId !== null} onClick={() => markReturned(t, reload)}>
            Back now
          </Button>
        )
      }
    />
  );
}

function toTour(v: Record<string, string>, myTeacherId: number | null, nameOf: (id: number) => string) {
  const teacher = myTeacherId ?? Number(v.teacher);
  const opt = (s: string) => s.trim() || null;
  return {
    teacher,
    full_name: nameOf(teacher) || null,
    role: v.role as StaffTour['role'],
    contact_number: opt(v.contact_number),
    location: v.location.trim(),
    tour_date: v.tour_date,
    time_out: v.time_out,
    expected_return_time: v.expected_return_time,
    actual_return_time: v.actual_return_time || null,
    vehicle_details: opt(v.vehicle_details),
    purpose_of_tour: v.purpose_of_tour.trim(),
    remarks: opt(v.remarks),
  };
}
