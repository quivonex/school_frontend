import { useMemo, useState } from 'react';
import { CircleCheck, CircleX, Clock, UserRound } from 'lucide-react';
import { transportApi } from '@/api/transport';
import { Badge, Card, CardBody, FormField, Input, PageHeader } from '@/components/ui';
import { DataTable, type Column } from '@/components/data';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { SummaryCards } from '../attendance/AttendanceBits';
import { recordStatus, todayIso } from '../attendance/attendanceCodes';
import { TransportTabs } from './TransportBits';
import { useTransport } from './useTransport';

export function DriverAttendancePage() {
  useDocumentTitle('Driver attendance');
  return <RequireSchool>{(schoolId) => <DriverAttendance schoolId={schoolId} />}</RequireSchool>;
}

/** Every driver with their check-in / check-out for a date (driver_attendance_filter, complete). */
function DriverAttendance({ schoolId }: { schoolId: number }) {
  const t = useTransport(schoolId);
  const [date, setDate] = useState(todayIso());
  const records = useAsync(() => transportApi.attendanceFilter({ date, user__school: schoolId }), [date, schoolId]);
  const rows = useMemo(() => {
    const byDriver = new Map((records.data ?? []).map((r) => [r.user, r]));
    return t.drivers.map((d) => ({ driver: d, record: byDriver.get(d.id) ?? null, status: recordStatus(byDriver.get(d.id)) }));
  }, [t.drivers, records.data]);
  const count = (s: string) => rows.filter((r) => r.status === s).length;
  type Row = (typeof rows)[number];
  const columns: Column<Row>[] = [
    { key: 'name', header: 'Driver', render: (r) => <span className="font-medium text-slate-900">{r.driver.name}</span>, sortValue: (r) => r.driver.name },
    { key: 'buses', header: 'Vehicles', render: (r) => r.driver.assigned_buses?.map((id) => t.busLabel(id)).join(', ') || '-' },
    { key: 'in', header: 'Check-in', render: (r) => r.record?.in_time ?? '-' },
    { key: 'out', header: 'Check-out', render: (r) => r.record?.out_time ?? '-' },
    { key: 'location', header: 'Location', hideOnMobile: true, render: (r) => r.record?.location || '-' },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (r.status === 'present' ? <Badge tone="success">Present</Badge> : r.status === 'in_only' ? <Badge tone="warning">In only</Badge> : <Badge tone="danger">No record</Badge>),
    },
  ];
  return (
    <>
      <PageHeader title="Driver attendance" description="Drivers check in and out with a selfie from the driver app or the driver portal." />
      <TransportTabs />
      <Card className="mb-5">
        <CardBody className="grid gap-4 sm:grid-cols-3">
          <FormField label="Date">
            <Input type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} />
          </FormField>
        </CardBody>
      </Card>
      <SummaryCards
        items={[
          { label: 'Drivers', value: t.drivers.length, icon: <UserRound className="h-5 w-5" /> },
          { label: 'Present', value: count('present'), tone: 'emerald', icon: <CircleCheck className="h-5 w-5" /> },
          { label: 'Checked in only', value: count('in_only'), tone: 'amber', icon: <Clock className="h-5 w-5" /> },
          { label: 'No record', value: count('absent'), tone: 'rose', icon: <CircleX className="h-5 w-5" /> },
        ]}
      />
      <Card>
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.driver.id}
          loading={t.loading || records.loading}
          error={t.error ?? records.error}
          onRetry={() => {
            t.reload();
            records.reload();
          }}
          emptyTitle="No drivers"
        />
      </Card>
    </>
  );
}
