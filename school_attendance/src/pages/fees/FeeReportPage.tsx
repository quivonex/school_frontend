import { useMemo, useState } from 'react';
import { CircleAlert, Download, IndianRupee, Play, Users, Wallet } from 'lucide-react';
import { feesApi } from '@/api/fees';
import { errorMessage } from '@/api/errors';
import { Alert, Button, Card, CardBody, CardHeader, Combobox, EmptyState, FormField, PageHeader } from '@/components/ui';
import { RequireSchool } from '@/school/RequireSchool';
import { useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrency } from '@/utils/format';
import { SummaryCards } from '../attendance/AttendanceBits';
import { downloadText } from '../attendance/attendanceCodes';
import { FeesTabs } from './FeeBits';
import { useYearIds } from './useYearIds';
import { classFeeSummary, mergeSummaries, type FeeSummary } from './feeUtils';

export function FeeReportPage() {
  useDocumentTitle('Fee collection report');
  return <RequireSchool>{(schoolId) => <Report schoolId={schoolId} />}</RequireSchool>;
}

interface ClassLine {
  id: number;
  label: string;
  summary: FeeSummary | null;
  error: string | null;
}

/**
 * Collection per class for an academic year. There is no school-wide fee report endpoint, so the
 * report loads fee-history for every classroom of the year (complete data per class) and adds the
 * backend's paid / pending amounts. Totals are shown only when every class loaded.
 */
function Report({ schoolId }: { schoolId: number }) {
  const years = useYearIds(schoolId);
  const classrooms = useClassrooms(schoolId);
  const [yearPick, setYearPick] = useState('');
  const yearId = Number(yearPick) || years.currentId;
  const yearName = years.nameOf(yearId);
  const rooms = useMemo(
    () => classrooms.rows.filter((c) => c.academic_year === yearName).sort((a, b) => `${a.standard}-${a.division}`.localeCompare(`${b.standard}-${b.division}`, 'en', { numeric: true })),
    [classrooms.rows, yearName],
  );
  const [lines, setLines] = useState<ClassLine[] | null>(null);
  const [running, setRunning] = useState(false);
  const [ranFor, setRanFor] = useState<number | null>(null);

  const run = async () => {
    if (running || !yearId) return;
    setRunning(true);
    setRanFor(yearId);
    const out: ClassLine[] = rooms.map((c) => ({ id: c.id, label: `${c.standard} - ${c.division}`, summary: null, error: null }));
    setLines([...out]);
    // A few classes at a time to keep the server load low.
    let next = 0;
    const worker = async () => {
      while (next < rooms.length) {
        const i = next++;
        const c = rooms[i];
        try {
          out[i] = { ...out[i], summary: classFeeSummary(await feesApi.classFees(schoolId, c.standard, c.division, yearId)) };
        } catch (err) {
          out[i] = { ...out[i], error: errorMessage(err) };
        }
        setLines([...out]);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    setRunning(false);
  };

  const shown = ranFor === yearId ? lines : null;
  const done = shown?.filter((l) => l.summary) ?? [];
  const failed = shown?.filter((l) => l.error) ?? [];
  const complete = !!shown && !running && done.length === shown.length;
  const total = complete ? mergeSummaries(done.map((l) => l.summary as FeeSummary)) : null;

  const csv = () => {
    if (!shown) return;
    const head = ['Class', 'Students', 'With fee', 'Without fee', 'Records paid', 'Records pending', 'Collected', 'Pending'];
    const rows = shown.map((l) => (l.summary ? [l.label, l.summary.students, l.summary.assigned, l.summary.notAssigned, l.summary.complete, l.summary.incomplete, l.summary.paid, l.summary.pending] : [l.label, 'error']));
    if (total) rows.push(['Total', total.students, total.assigned, total.notAssigned, total.complete, total.incomplete, total.paid, total.pending]);
    downloadText(`fee_collection_${yearName}.csv`, [head, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n'));
  };

  return (
    <>
      <PageHeader
        title="Fee collection report"
        description="Collected and pending fees per class for an academic year."
        actions={
          complete && (
            <Button variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={csv}>
              Download CSV
            </Button>
          )
        }
      />
      <FeesTabs />
      <Card className="mb-5">
        <CardBody className="flex flex-wrap items-end gap-4">
          <FormField label="Academic year" className="w-full sm:w-56">
            <Combobox value={yearId ? String(yearId) : ''} onChange={setYearPick} options={years.options} loading={years.loading} />
          </FormField>
          <Button leftIcon={<Play className="h-4 w-4" />} loading={running} disabled={!yearId || rooms.length === 0} onClick={run}>
            {shown ? 'Refresh report' : 'Build report'}
          </Button>
          <p className="text-sm text-slate-500">{rooms.length} class(es) in {yearName || 'this year'}. Each class is loaded in full.</p>
        </CardBody>
      </Card>
      {failed.length > 0 && !running && (
        <Alert tone="warning" className="mb-4">
          {failed.length} class(es) could not be loaded, so no school total is shown. Refresh to try again.
        </Alert>
      )}
      {total && (
        <SummaryCards
          items={[
            { label: 'Students', value: total.students, icon: <Users className="h-5 w-5" />, hint: `${total.notAssigned} without a fee` },
            { label: 'Collected', value: formatCurrency(total.paid), tone: 'emerald', icon: <Wallet className="h-5 w-5" /> },
            { label: 'Pending', value: formatCurrency(total.pending), tone: 'amber', icon: <IndianRupee className="h-5 w-5" /> },
            { label: 'Records not fully paid', value: total.incomplete, tone: 'rose', icon: <CircleAlert className="h-5 w-5" /> },
          ]}
        />
      )}
      {!shown ? (
        <Card>
          <EmptyState title="Choose a year and build the report" />
        </Card>
      ) : (
        <Card>
          <CardHeader title={`Classes · ${yearName}`} description={running ? `Loading ${done.length + failed.length} of ${shown.length}…` : undefined} />
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3 text-right">Students</th>
                  <th className="px-4 py-3 text-right">Without fee</th>
                  <th className="px-4 py-3 text-right">Not fully paid</th>
                  <th className="px-4 py-3 text-right">Collected</th>
                  <th className="px-4 py-3 text-right">Pending</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{l.label}</td>
                    {l.summary ? (
                      <>
                        <td className="px-4 py-3 text-right">{l.summary.students}</td>
                        <td className="px-4 py-3 text-right">{l.summary.notAssigned}</td>
                        <td className="px-4 py-3 text-right">{l.summary.incomplete}</td>
                        <td className="px-4 py-3 text-right text-emerald-700">{formatCurrency(l.summary.paid)}</td>
                        <td className="px-4 py-3 text-right text-amber-700">{formatCurrency(l.summary.pending)}</td>
                      </>
                    ) : (
                      <td colSpan={5} className={l.error ? 'px-4 py-3 text-right text-red-600' : 'px-4 py-3 text-right text-slate-400'}>
                        {l.error ?? 'Loading…'}
                      </td>
                    )}
                  </tr>
                ))}
                {total && (
                  <tr className="bg-slate-50 font-semibold">
                    <td className="px-4 py-3">Total</td>
                    <td className="px-4 py-3 text-right">{total.students}</td>
                    <td className="px-4 py-3 text-right">{total.notAssigned}</td>
                    <td className="px-4 py-3 text-right">{total.incomplete}</td>
                    <td className="px-4 py-3 text-right">{formatCurrency(total.paid)}</td>
                    <td className="px-4 py-3 text-right">{formatCurrency(total.pending)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
