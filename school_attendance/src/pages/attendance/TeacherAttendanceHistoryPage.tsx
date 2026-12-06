import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { CalendarCheck, CircleCheck, Clock, History } from 'lucide-react';
import { attendanceApi } from '@/api/attendance';
import { Badge, Card, CardBody, CardHeader, Combobox, EmptyState, ErrorState, FormField, Input, PageHeader, PageLoader } from '@/components/ui';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useMyTeacherId } from '@/hooks/useAcademics';
import { useTeacherNames } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { SummaryCards, TeacherAttendanceTabs } from './AttendanceBits';
import { recordStatus, thisMonth } from './attendanceCodes';

export function TeacherAttendanceHistoryPage() {
  useDocumentTitle('Teacher attendance history');
  return <RequireSchool>{(schoolId) => <HistoryView schoolId={schoolId} />}</RequireSchool>;
}

/** A teacher's records for a month (tech_att_retrive_by_month). Teachers only see their own. */
function HistoryView({ schoolId }: { schoolId: number }) {
  const [params] = useSearchParams();
  const myTeacherId = useMyTeacherId();
  const teachers = useTeacherNames(myTeacherId ? null : schoolId);
  const [picked, setPicked] = useState(params.get('teacher') ?? '');
  const [month, setMonth] = useState(params.get('month') || thisMonth());
  const teacherId = myTeacherId ?? (Number(picked) || null);
  const query = useAsync(async () => (teacherId && month ? attendanceApi.teacherRecords(teacherId, { month }) : []), [teacherId, month]);
  const rows = useMemo(() => (query.data ?? []).slice().sort((a, b) => b.date.localeCompare(a.date)), [query.data]);
  const present = rows.filter((r) => recordStatus(r) === 'present').length;
  const inOnly = rows.filter((r) => recordStatus(r) === 'in_only').length;

  return (
    <>
      <PageHeader title={myTeacherId ? 'My attendance history' : 'Teacher attendance history'} description="Check-in and check-out records for a month." />
      <TeacherAttendanceTabs />
      <Card className="mb-5">
        <CardBody className="grid gap-4 sm:grid-cols-3">
          {!myTeacherId && (
            <FormField label="Teacher">
              <Combobox value={picked} onChange={setPicked} options={teachers.options} loading={teachers.loading} />
            </FormField>
          )}
          <FormField label="Month">
            <Input type="month" value={month} max={thisMonth()} onChange={(e) => setMonth(e.target.value)} />
          </FormField>
        </CardBody>
      </Card>
      {!teacherId ? (
        <Card>
          <EmptyState icon={<History className="h-6 w-6" />} title="Choose a teacher" />
        </Card>
      ) : query.loading ? (
        <PageLoader />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.reload} />
      ) : (
        <>
          <SummaryCards
            items={[
              { label: 'Days recorded', value: rows.length, icon: <CalendarCheck className="h-5 w-5" /> },
              { label: 'Present', value: present, tone: 'emerald', icon: <CircleCheck className="h-5 w-5" />, hint: 'Checked in and out' },
              { label: 'Checked in only', value: inOnly, tone: 'amber', icon: <Clock className="h-5 w-5" /> },
            ]}
          />
          <Card>
            <CardHeader title={myTeacherId ? month : `${teachers.name(teacherId) || `Teacher #${teacherId}`} · ${month}`} />
            {rows.length === 0 ? (
              <EmptyState title="No attendance records this month" />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Check-in</th>
                      <th className="px-4 py-3">Check-out</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {new Date(`${r.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{r.in_time ?? '-'}</td>
                        <td className="px-4 py-3 text-slate-700">{r.out_time ?? '-'}</td>
                        <td className="max-w-56 truncate px-4 py-3 text-slate-500">{r.location || '-'}</td>
                        <td className="px-4 py-3">{recordStatus(r) === 'present' ? <Badge tone="success">Present</Badge> : <Badge tone="warning">In only</Badge>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </>
  );
}
