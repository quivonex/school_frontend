import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { CircleCheck, CircleX, Download, Percent, Users } from 'lucide-react';
import { attendanceApi, type AttendanceReportRow } from '@/api/attendance';
import { Alert, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, FormField, Input, PageHeader, PageLoader, Select } from '@/components/ui';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Legend, SummaryCards, TeacherAttendanceTabs } from './AttendanceBits';
import { AttendanceGrid } from './AttendanceReport';
import { downloadText, reportCsv, reportTotals, thisMonth, todayIso } from './attendanceCodes';

export function TeacherAttendanceReportPage() {
  useDocumentTitle('Teacher attendance report');
  return <RequireSchool>{(schoolId) => <Report schoolId={schoolId} />}</RequireSchool>;
}

/**
 * Month or date-range report of every active teacher (tech_att_retrive_all). Day codes, present and
 * absent counts come from the backend; totals are summed over every row it returns (no paging).
 */
function Report({ schoolId }: { schoolId: number }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'month' | 'range'>('month');
  const [month, setMonth] = useState(thisMonth());
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const rangeError = mode === 'range' && from && to && to < from ? 'The end date is before the start date.' : null;
  const ready = mode === 'month' ? !!month : !!from && !!to && !rangeError;
  const query = useAsync(
    async () => (ready ? attendanceApi.teacherReport(schoolId, mode === 'month' ? { month } : { start_date: from, end_date: to }) : null),
    [ready, schoolId, mode, month, from, to],
  );
  const rows: AttendanceReportRow[] = useMemo(() => (query.data ?? []).slice().sort((a, b) => String(a.teacher_name).localeCompare(String(b.teacher_name))), [query.data]);
  const totals = reportTotals(rows);
  const name = (r: AttendanceReportRow) => String(r.teacher_name ?? `#${r.teacher_id}`).replace(/\s+/g, ' ').trim();
  const periodLabel = mode === 'month' ? month : `${from}_to_${to}`;

  return (
    <>
      <PageHeader
        title="Teacher attendance report"
        description="Codes per day and attendance % for every teacher. Sundays are not counted."
        actions={
          rows.length > 0 && (
            <Button variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={() => downloadText(`teacher_attendance_${periodLabel}.csv`, reportCsv(rows, name))}>
              Download CSV
            </Button>
          )
        }
      />
      <TeacherAttendanceTabs />
      <Card className="mb-5">
        <CardBody className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            <FormField label="Month">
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
      <Alert tone="info" className="mb-5">
        Leave codes (SL / CL / PL) are shown by the server for any leave application covering the day, including ones still pending. Paid holidays are not
        marked in this report by the current backend.
      </Alert>
      {!ready ? (
        <Card>
          <EmptyState icon={<Users className="h-6 w-6" />} title="Choose a period" />
        </Card>
      ) : query.loading ? (
        <PageLoader />
      ) : query.error ? (
        <ErrorState message={query.error} onRetry={query.reload} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState title="No active teachers" />
        </Card>
      ) : (
        <>
          <SummaryCards
            items={[
              { label: 'Teachers', value: totals.people, icon: <Users className="h-5 w-5" /> },
              { label: 'Present days', value: totals.present, tone: 'emerald', icon: <CircleCheck className="h-5 w-5" /> },
              { label: 'Absent days', value: totals.absent, tone: 'rose', icon: <CircleX className="h-5 w-5" /> },
              { label: 'Overall attendance', value: totals.percent === null ? '-' : `${totals.percent}%`, tone: 'sky', icon: <Percent className="h-5 w-5" /> },
            ]}
          />
          <Card>
            <CardHeader title="All teachers" description={mode === 'month' ? month : `${from} to ${to}`} actions={<Legend teacher />} />
            <AttendanceGrid rows={rows} nameOf={name} onRowClick={(r) => r.teacher_id && navigate(`/attendance/teachers/history?teacher=${r.teacher_id}&month=${mode === 'month' ? month : ''}`)} />
          </Card>
        </>
      )}
    </>
  );
}
