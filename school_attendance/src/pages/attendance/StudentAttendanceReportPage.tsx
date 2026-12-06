import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { CircleCheck, CircleX, Download, Percent, Users } from 'lucide-react';
import { attendanceApi, type AttendanceReportRow } from '@/api/attendance';
import { studentsApi } from '@/api/students';
import { Button, Card, CardBody, CardHeader, Combobox, EmptyState, ErrorState, FormField, Input, PageHeader, PageLoader, Select } from '@/components/ui';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useAcademicYears, useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Legend, StudentAttendanceTabs, SummaryCards } from './AttendanceBits';
import { AttendanceGrid } from './AttendanceReport';
import { downloadText, reportCsv, reportTotals, thisMonth, todayIso } from './attendanceCodes';

export function StudentAttendanceReportPage() {
  useDocumentTitle('Attendance report');
  return <RequireSchool>{(schoolId) => <Report schoolId={schoolId} />}</RequireSchool>;
}

/**
 * Month or date-range report of a class (student_att_by_std_div): a code per day and present /
 * absent counts per student, as computed by the backend. Totals are summed over every row returned.
 */
function Report({ schoolId }: { schoolId: number }) {
  const navigate = useNavigate();
  const years = useAcademicYears(schoolId);
  const classrooms = useClassrooms(schoolId);
  const [year, setYear] = useState('');
  const [classId, setClassId] = useState('');
  const [mode, setMode] = useState<'month' | 'range'>('month');
  const [month, setMonth] = useState(thisMonth());
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const activeYear = year || years.current;
  const room = classrooms.find(Number(classId) || null);
  const rangeError = mode === 'range' && from && to && to < from ? 'The end date is before the start date.' : null;
  const ready = !!room && (mode === 'month' ? !!month : !!from && !!to && !rangeError);

  const query = useAsync(async () => {
    if (!ready || !room) return null;
    const [report, students] = await Promise.all([
      attendanceApi.classReport(room.standard, room.division, mode === 'month' ? { month } : { start_date: from, end_date: to }),
      studentsApi.byClass(schoolId, room.standard, room.division),
    ]);
    // The report matches standard + division only; keep the students of this school's classroom.
    const ids = new Set(students.filter((s) => !s.classroom || s.classroom === room.id).map((s) => s.id));
    return report.filter((r) => r.student_id !== undefined && ids.has(r.student_id));
  }, [ready, room?.id, mode, month, from, to, schoolId]);
  const rows: AttendanceReportRow[] = useMemo(() => (query.data ?? []).slice().sort((a, b) => String(a.student_name).localeCompare(String(b.student_name))), [query.data]);
  const totals = reportTotals(rows);
  const name = (r: AttendanceReportRow) => String(r.student_name ?? `#${r.student_id}`).replace(/\s+/g, ' ').trim();
  const periodLabel = mode === 'month' ? month : `${from}_to_${to}`;

  return (
    <>
      <PageHeader
        title="Attendance report"
        description="Codes per day and attendance % for each student of a class. Sundays and paid holidays are not counted."
        actions={
          rows.length > 0 && (
            <Button
              variant="outline"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => downloadText(`attendance_${room?.standard}-${room?.division}_${periodLabel}.csv`, reportCsv(rows, name))}
            >
              Download CSV
            </Button>
          )
        }
      />
      <StudentAttendanceTabs />
      <Card className="mb-5">
        <CardBody className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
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
          <FormField label="Period">
            <Select
              value={mode}
              onChange={(e) => setMode(e.target.value as 'month' | 'range')}
              options={[
                { value: 'month', label: 'Month' },
                { value: 'range', label: 'Date range' },
              ]}
            />
          </FormField>
          {mode === 'month' ? (
            <FormField label="Month" hint="Up to today; future months are refused.">
              <Input type="month" value={month} max={thisMonth()} onChange={(e) => setMonth(e.target.value)} />
            </FormField>
          ) : (
            <>
              <FormField label="From">
                <Input type="date" value={from} max={todayIso()} onChange={(e) => setFrom(e.target.value)} />
              </FormField>
              <FormField label="To" error={rangeError ?? undefined}>
                <Input type="date" value={to} max={todayIso()} onChange={(e) => setTo(e.target.value)} invalid={!!rangeError} />
              </FormField>
            </>
          )}
        </CardBody>
      </Card>

      {!ready ? (
        <Card>
          <EmptyState icon={<Users className="h-6 w-6" />} title="Choose a class and a period" />
        </Card>
      ) : query.loading ? (
        <PageLoader />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.reload} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState title="No students in this class" />
        </Card>
      ) : (
        <>
          <SummaryCards
            items={[
              { label: 'Students', value: totals.people, icon: <Users className="h-5 w-5" /> },
              { label: 'Present days', value: totals.present, tone: 'emerald', icon: <CircleCheck className="h-5 w-5" /> },
              { label: 'Absent days', value: totals.absent, tone: 'rose', icon: <CircleX className="h-5 w-5" /> },
              { label: 'Class attendance', value: totals.percent === null ? '-' : `${totals.percent}%`, tone: 'sky', icon: <Percent className="h-5 w-5" /> },
            ]}
          />
          <Card>
            <CardHeader title={`Class ${room?.standard} - ${room?.division}`} description={mode === 'month' ? month : `${from} to ${to}`} actions={<Legend />} />
            <AttendanceGrid rows={rows} nameOf={name} onRowClick={(r) => r.student_id && navigate(`/attendance/students/history?student=${r.student_id}&class=${room?.id}&month=${mode === 'month' ? month : ''}`)} />
          </Card>
        </>
      )}
    </>
  );
}
