import { useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import { attendanceApi } from '@/api/attendance';
import { errorMessage } from '@/api/errors';
import { studentName } from '@/api/students';
import { Alert, Badge, Button, Card, CardBody, CardHeader, ErrorState, FormField, Input, PageHeader, PageLoader } from '@/components/ui';
import { DataTable } from '@/components/data';
import { useAsync } from '@/hooks/useAsync';
import { useMyStudent } from '@/hooks/useAcademics';
import { formatDate } from '@/utils/format';
import { thisMonth, todayIso } from './attendanceCodes';

/**
 * Student portal: own attendance for a month (retrieve_attendance, the endpoint students may use).
 * If that endpoint fails, the student can still check one day (attendance/summary).
 */
export function MyAttendance({ schoolId }: { schoolId: number }) {
  const me = useMyStudent();
  const s = me.data;
  const [month, setMonth] = useState(thisMonth());
  const monthQuery = useAsync(async () => (s ? attendanceApi.studentMonth(s.id, month) : []), [s?.id, month]);
  const [day, setDay] = useState(todayIso());
  const [dayResult, setDayResult] = useState<string | null>(null);
  const [dayBusy, setDayBusy] = useState(false);

  if (me.loading) return <PageLoader />;
  if (me.error || !s) return <ErrorState message={me.error ?? 'Your student record could not be loaded.'} onRetry={me.reload} />;

  const checkDay = async () => {
    setDayBusy(true);
    setDayResult(null);
    try {
      const res = await attendanceApi.classDay(schoolId, s.standard, s.division, day, s.academic_year);
      const mine = res.students.find((x) => String(x.roll_number ?? '') === String(s.roll_number ?? '') && x.name.startsWith(s.first_name));
      setDayResult(mine ? (mine.status === 'present' ? 'present' : 'absent') : 'unknown');
    } catch (err) {
      setDayResult(`error:${errorMessage(err)}`);
    } finally {
      setDayBusy(false);
    }
  };

  const rows = (monthQuery.data ?? []).slice().sort((a, b) => a.date.localeCompare(b.date));

  return (
    <>
      <PageHeader title="My attendance" description={`${studentName(s)} · Class ${s.standard} - ${s.division}`} />
      <Card className="mb-5">
        <CardHeader
          icon={<CalendarCheck className="h-5 w-5" />}
          title="Days recorded"
          description="Days with an in-time and out-time from the class photo."
          actions={<Input type="month" aria-label="Month" value={month} max={thisMonth()} onChange={(e) => setMonth(e.target.value)} className="w-44" />}
        />
        {monthQuery.error ? (
          <CardBody>
            <Alert tone="warning">The month view could not be loaded ({monthQuery.error}). You can still check a single day below.</Alert>
          </CardBody>
        ) : (
          <DataTable
            columns={[
              { key: 'date', header: 'Date', render: (r) => formatDate(r.date), sortValue: (r) => r.date },
              { key: 'in_time', header: 'In' },
              { key: 'out_time', header: 'Out' },
            ]}
            rows={rows}
            rowKey={(r) => r.date}
            loading={monthQuery.loading}
            emptyTitle="No attendance recorded this month"
          />
        )}
        {!monthQuery.error && !monthQuery.loading && rows.length > 0 && (
          <CardBody className="border-t border-slate-100 text-sm text-slate-600">
            {rows.length} day{rows.length === 1 ? '' : 's'} recorded in {month}.
          </CardBody>
        )}
      </Card>
      <Card>
        <CardHeader title="Check a day" description="Present when the class photo recorded you that day." />
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <FormField label="Date" className="sm:w-48">
            <Input type="date" value={day} max={todayIso()} onChange={(e) => setDay(e.target.value)} />
          </FormField>
          <Button variant="outline" loading={dayBusy} onClick={checkDay}>
            Check
          </Button>
          {dayResult === 'present' && <Badge tone="success">Present on {formatDate(day)}</Badge>}
          {dayResult === 'absent' && <Badge tone="danger">Absent on {formatDate(day)}</Badge>}
          {dayResult === 'unknown' && <span className="text-sm text-slate-500">Not found in the class list.</span>}
          {dayResult?.startsWith('error:') && <span className="text-sm text-red-600">{dayResult.slice(6)}</span>}
        </CardBody>
      </Card>
    </>
  );
}
