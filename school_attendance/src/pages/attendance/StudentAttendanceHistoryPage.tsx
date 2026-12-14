import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { CalendarCheck, CircleCheck, CircleX, Percent, UserRound } from 'lucide-react';
import { attendanceApi } from '@/api/attendance';
import { studentName, studentsApi } from '@/api/students';
import { Card, CardBody, CardHeader, Combobox, EmptyState, ErrorState, FormField, Input, PageHeader, PageLoader } from '@/components/ui';
import { DataTable } from '@/components/data';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useAcademicYears, useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';
import { Legend, PercentBadge, StudentAttendanceTabs, SummaryCards } from './AttendanceBits';
import { KIND_CLASS, parseCode, percentage, thisMonth } from './attendanceCodes';

export function StudentAttendanceHistoryPage() {
  useDocumentTitle('Student attendance history');
  return <RequireSchool>{(schoolId) => <History schoolId={schoolId} />}</RequireSchool>;
}

const time = (t: string | null) => (t ? t.replace(/^\d{4}-\d{2}-\d{2}\s+/, '').slice(0, 8) : '-');

/** One student's month: a calendar of day codes (backend report) and the recorded in / out times. */
function History({ schoolId }: { schoolId: number }) {
  const [params] = useSearchParams();
  const years = useAcademicYears(schoolId);
  const classrooms = useClassrooms(schoolId);
  const [year, setYear] = useState('');
  const [classId, setClassId] = useState(params.get('class') ?? '');
  const [studentId, setStudentId] = useState(params.get('student') ?? '');
  const [month, setMonth] = useState(params.get('month') || thisMonth());
  const room = classrooms.find(Number(classId) || null);
  const activeYear = year || room?.academic_year || years.current;

  const students = useAsync(
    async () => (room ? (await studentsApi.byClass(schoolId, room.standard, room.division, room.academic_year)).filter((s) => !s.classroom || s.classroom === room.id) : []),
    [schoolId, room?.id],
  );
  const student = (students.data ?? []).find((s) => s.id === Number(studentId)) ?? null;
  const data = useAsync(async () => {
    if (!room || !student || !month) return null;
    const [y, m] = month.split('-').map(Number);
    const last = new Date(y, m, 0).getDate();
    const [report, records] = await Promise.all([
      attendanceApi.classReport(room.standard, room.division, { month }, schoolId, room.academic_year),
      attendanceApi.filterStudentRecords({ school: schoolId, student: student.id, date__gte: `${month}-01`, date__lte: `${month}-${String(last).padStart(2, '0')}` }),
    ]);
    return { row: report.find((r) => r.student_id === student.id) ?? null, records: (records.data ?? []).slice().sort((a, b) => a.date.localeCompare(b.date)) };
  }, [schoolId, room?.id, student?.id, month]);

  const calendar = useMemo(() => {
    if (!month) return [];
    const [y, m] = month.split('-').map(Number);
    const first = new Date(y, m - 1, 1).getDay(); // 0 = Sunday
    const days = new Date(y, m, 0).getDate();
    const lead = (first + 6) % 7; // weeks start on Monday
    return [...Array.from({ length: lead }, () => null), ...Array.from({ length: days }, (_, i) => i + 1)];
  }, [month]);

  const row = data.data?.row ?? null;

  return (
    <>
      <PageHeader title="Student attendance history" description="A student's attendance for a month." />
      <StudentAttendanceTabs />
      <Card className="mb-5">
        <CardBody className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label="Academic year">
            <Combobox
              value={activeYear}
              onChange={(v) => {
                setYear(v);
                setClassId('');
                setStudentId('');
              }}
              options={years.options.length ? years.options : classrooms.yearOptions}
            />
          </FormField>
          <FormField label="Class">
            <Combobox
              value={classId}
              onChange={(v) => {
                setClassId(v);
                setStudentId('');
              }}
              options={classrooms.classroomOptions(activeYear || undefined)}
              loading={classrooms.loading}
            />
          </FormField>
          <FormField label="Student">
            <Combobox
              value={studentId}
              onChange={setStudentId}
              options={(students.data ?? []).map((s) => ({ value: String(s.id), label: studentName(s), description: s.roll_number ? `Roll ${s.roll_number}` : undefined }))}
              loading={students.loading}
              disabled={!room}
            />
          </FormField>
          <FormField label="Month">
            <Input type="month" value={month} max={thisMonth()} onChange={(e) => setMonth(e.target.value)} />
          </FormField>
        </CardBody>
      </Card>

      {!student ? (
        <Card>
          <EmptyState icon={<UserRound className="h-6 w-6" />} title="Choose a student" />
        </Card>
      ) : data.loading ? (
        <PageLoader />
      ) : data.error ? (
        <ErrorState message={data.error} onRetry={data.reload} />
      ) : (
        <>
          {row && (
            <SummaryCards
              items={[
                { label: 'Working days', value: row.present_days + row.absent_days, icon: <CalendarCheck className="h-5 w-5" /> },
                { label: 'Present', value: row.present_days, tone: 'emerald', icon: <CircleCheck className="h-5 w-5" /> },
                { label: 'Absent', value: row.absent_days, tone: 'rose', icon: <CircleX className="h-5 w-5" /> },
                { label: 'Attendance', value: percentage(row) === null ? '-' : `${percentage(row)}%`, tone: 'sky', icon: <Percent className="h-5 w-5" /> },
              ]}
            />
          )}
          <div className="grid gap-5 lg:grid-cols-[minmax(0,26rem)_1fr]">
            <Card>
              <CardHeader title={studentName(student)} description={row ? <PercentBadge row={row} /> : 'No report for this month.'} />
              <CardBody>
                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-500">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                  {calendar.map((day, i) => {
                    if (day === null) return <span key={`e${i}`} />;
                    const code = parseCode(row?.attendance_details[String(day)]);
                    return (
                      <span key={day} title={code.label} className={cn('flex aspect-square flex-col items-center justify-center rounded-lg ring-1 ring-inset', KIND_CLASS[code.kind])}>
                        <span className="text-xs font-semibold">{day}</span>
                        <span className="text-[10px]">{code.short}</span>
                      </span>
                    );
                  })}
                </div>
                <div className="mt-4">
                  <Legend />
                </div>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Recorded times" description="From the class photos." />
              <DataTable
                columns={[
                  { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
                  { key: 'day', header: 'Day', hideOnMobile: true },
                  { key: 'in_time', header: 'In', render: (r) => time(r.in_time) },
                  { key: 'out_time', header: 'Out', render: (r) => time(r.out_time) },
                ]}
                rows={data.data?.records ?? []}
                rowKey={(r) => r.id}
                emptyTitle="No photo attendance recorded this month"
              />
            </Card>
          </div>
        </>
      )}
    </>
  );
}
