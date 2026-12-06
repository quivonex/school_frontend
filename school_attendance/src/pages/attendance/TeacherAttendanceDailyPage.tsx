import { useMemo, useState } from 'react';
import { CircleCheck, CircleX, Clock, Users } from 'lucide-react';
import { attendanceApi } from '@/api/attendance';
import { Badge, Card, CardBody, CardHeader, ErrorState, FormField, Input, PageHeader, PageLoader } from '@/components/ui';
import { SearchInput } from '@/components/data';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useTeacherNames } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { SummaryCards, TeacherAttendanceTabs } from './AttendanceBits';
import { recordStatus, todayIso } from './attendanceCodes';

export function TeacherAttendanceDailyPage() {
  useDocumentTitle('Teacher attendance · daily');
  return <RequireSchool>{(schoolId) => <TeacherDaily schoolId={schoolId} />}</RequireSchool>;
}

/**
 * Every active teacher of the school with their record for one date (tech_att_filter, all rows,
 * no pagination). Teachers with no record are listed as absent; the counts cover the full list.
 */
export function TeacherDaily({ schoolId }: { schoolId: number }) {
  const teachers = useTeacherNames(schoolId);
  const [date, setDate] = useState(todayIso());
  const [search, setSearch] = useState('');
  const records = useAsync(async () => (date ? ((await attendanceApi.filterTeacherRecords({ school: schoolId, date })).data ?? []) : []), [schoolId, date]);

  const rows = useMemo(() => {
    const byTeacher = new Map((records.data ?? []).map((r) => [r.user, r]));
    return (teachers.data ?? [])
      .map((t) => ({ id: t.id, name: t.name || `Teacher #${t.id}`, record: byTeacher.get(t.id) ?? null, status: recordStatus(byTeacher.get(t.id)) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [teachers.data, records.data]);
  const visible = rows.filter((r) => r.name.toLowerCase().includes(search.trim().toLowerCase()));
  const count = (s: string) => rows.filter((r) => r.status === s).length;

  return (
    <>
      <PageHeader title="Teacher attendance" description="Check-in and check-out of every teacher for a day." />
      <TeacherAttendanceTabs />
      <Card className="mb-5">
        <CardBody className="grid gap-4 sm:grid-cols-3">
          <FormField label="Date">
            <Input type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} />
          </FormField>
        </CardBody>
      </Card>
      {teachers.loading || records.loading ? (
        <PageLoader />
      ) : teachers.error || records.error ? (
        <ErrorState
          message={teachers.error ?? records.error ?? ''}
          onRetry={() => {
            teachers.reload();
            records.reload();
          }}
        />
      ) : (
        <>
          <SummaryCards
            items={[
              { label: 'Teachers', value: rows.length, icon: <Users className="h-5 w-5" /> },
              { label: 'Present', value: count('present'), tone: 'emerald', icon: <CircleCheck className="h-5 w-5" />, hint: 'Checked in and out' },
              { label: 'Checked in only', value: count('in_only'), tone: 'amber', icon: <Clock className="h-5 w-5" /> },
              { label: 'No record', value: count('absent'), tone: 'rose', icon: <CircleX className="h-5 w-5" />, hint: 'Absent, on leave or holiday' },
            ]}
          />
          <Card>
            <CardHeader title={date} actions={<SearchInput value={search} onChange={setSearch} placeholder="Search teacher" />} />
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Teacher</th>
                    <th className="px-4 py-3">Check-in</th>
                    <th className="px-4 py-3">Check-out</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        No teachers found.
                      </td>
                    </tr>
                  ) : (
                    visible.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-3 font-medium text-slate-900">{r.name}</td>
                        <td className="px-4 py-3 text-slate-700">{r.record?.in_time ?? '-'}</td>
                        <td className="px-4 py-3 text-slate-700">{r.record?.out_time ?? '-'}</td>
                        <td className="max-w-56 truncate px-4 py-3 text-slate-500">{r.record?.location || '-'}</td>
                        <td className="px-4 py-3">
                          {r.status === 'present' ? <Badge tone="success">Present</Badge> : r.status === 'in_only' ? <Badge tone="warning">In only</Badge> : <Badge tone="danger">No record</Badge>}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
