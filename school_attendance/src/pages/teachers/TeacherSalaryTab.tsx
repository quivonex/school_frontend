import { useEffect, useState } from 'react';
import { Calculator, Download, FolderOpen, Save, Trash2, Wallet } from 'lucide-react';
import { teachersApi, type PaymentReport, type SalaryDetails, type Teacher } from '@/api/teachers';
import { errorMessage } from '@/api/errors';
import { Alert, Button, Card, CardBody, CardHeader, ConfirmDialog, FormField, Input, Select, useToast } from '@/components/ui';
import { EntityFields, rulesFrom, type FieldDef } from '@/components/form/EntityForm';
import { useForm } from '@/components/form/useForm';
import { usePermissions } from '@/auth/useAuth';
import { formatCurrency, str } from '@/utils/format';
import { decimal, wholeNumber } from '@/utils/validators';
import { salaryIds } from './recordIds';

const SALARY_FIELDS: FieldDef[] = [
  { name: 'basic_salary', label: 'Basic salary (₹ / month)', required: true, inputMode: 'decimal', validators: [decimal] },
  { name: 'hra', label: 'HRA (₹)', inputMode: 'decimal', validators: [decimal] },
  { name: 'conveyance_allowance', label: 'Conveyance allowance (₹)', inputMode: 'decimal', validators: [decimal] },
  { name: 'special_allowance', label: 'Special allowance (₹)', inputMode: 'decimal', validators: [decimal] },
  { name: 'salary_difference', label: 'Salary difference (₹)', inputMode: 'decimal', validators: [decimal] },
  { name: 'pf_number', label: 'PF number', maxLength: 50 },
  { name: 'uan_number', label: 'UAN number', maxLength: 50 },
  { name: 'esic_number', label: 'ESIC number', maxLength: 50 },
];
const EMPTY = { basic_salary: '', hra: '0', conveyance_allowance: '0', special_allowance: '0', salary_difference: '', pf_number: '', uan_number: '', esic_number: '' };

/**
 * Salary details (one record per teacher per calendar year) and the monthly salary report / PDF.
 * The backend has no "list salary records" endpoint: records made or opened in this browser are
 * remembered; others can be opened by their record id.
 */
export function TeacherSalaryTab({ teacher, schoolId }: { teacher: Teacher; schoolId: number }) {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  return (
    <div className="space-y-5">
      <SalaryDetailsCard key={`${teacher.id}-${year}`} teacher={teacher} year={year} setYear={setYear} />
      <MonthlyReportCard teacher={teacher} schoolId={schoolId} />
    </div>
  );
}

function SalaryDetailsCard({ teacher, year, setYear }: { teacher: Teacher; year: number; setYear: (y: number) => void }) {
  const toast = useToast();
  const { can } = usePermissions();
  const [record, setRecord] = useState<SalaryDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [openId, setOpenId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const canEdit = can('teacher_profile/teacher_payment/update/');
  const canCreate = can('teacher_profile/teacher_payment/create/');

  const form = useForm<Record<string, string>>({
    initialValues: EMPTY,
    rules: rulesFrom(SALARY_FIELDS),
    onSubmit: async (values) => {
      const payload: Record<string, unknown> = { teacher: teacher.id, year };
      for (const [k, v] of Object.entries(values)) payload[k] = v === '' ? null : v;
      for (const k of ['hra', 'conveyance_allowance', 'special_allowance']) if (payload[k] === null) payload[k] = 0;
      const saved = record ? await teachersApi.updateSalary({ ...(payload as Partial<SalaryDetails>), id: record.id }) : await teachersApi.createSalary(payload as Omit<SalaryDetails, 'id'>);
      salaryIds.set(teacher.id, year, saved.id);
      setRecord(saved);
      toast.success(record ? 'Salary details updated' : 'Salary details saved', `Record #${saved.id}`);
    },
  });
  const { setValues } = form;

  const load = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const r = await teachersApi.getSalary(id);
      if (r.teacher !== teacher.id) throw new Error(`Record #${id} belongs to another teacher.`);
      if (r.year && r.year !== year) setYear(r.year);
      salaryIds.set(teacher.id, r.year ?? year, r.id);
      setRecord(r);
      setValues(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, str((r as unknown as Record<string, unknown>)[k])])));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const known = salaryIds.get(teacher.id, year);
    if (known) void load(known);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const years = [year - 1, year, year + 1].filter((v, i, a) => a.indexOf(v) === i);

  return (
    <Card>
      <CardHeader
        icon={<Wallet className="h-5 w-5" />}
        title="Salary details"
        description={record ? `Record #${record.id} for ${year}` : `No record opened for ${year}.`}
        actions={
          <Select
            aria-label="Year"
            className="w-28"
            value={String(year)}
            onChange={(e) => setYear(Number(e.target.value))}
            options={years.map((y) => ({ value: String(y), label: String(y) }))}
          />
        }
      />
      <CardBody className="space-y-4">
        {error && <Alert tone="danger">{error}</Alert>}
        {!record && (
          <div className="flex flex-col gap-2 rounded-lg bg-slate-50 p-3 sm:flex-row sm:items-end">
            <FormField label="Open an existing record by ID" className="flex-1" hint="Shown after saving; one record per teacher per year.">
              <Input value={openId} onChange={(e) => setOpenId(e.target.value.replace(/\D/g, ''))} inputMode="numeric" />
            </FormField>
            <Button variant="outline" loading={loading} disabled={!openId || !!wholeNumber(openId)} leftIcon={<FolderOpen className="h-4 w-4" />} onClick={() => load(Number(openId))}>
              Open
            </Button>
          </div>
        )}
        {(record ? canEdit : canCreate) ? (
          <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
            {form.errors._form && <Alert tone="danger">{form.errors._form}</Alert>}
            <EntityFields fields={SALARY_FIELDS} values={form.values} errors={form.errors as Record<string, string>} setValue={form.setValue} />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={form.submitting} leftIcon={<Save className="h-4 w-4" />}>
                {record ? 'Save changes' : `Create for ${year}`}
              </Button>
              {record && can('teacher_profile/teacher_payment/delete/') && (
                <Button type="button" variant="ghost" leftIcon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirm(true)}>
                  Delete record
                </Button>
              )}
            </div>
          </form>
        ) : (
          <p className="text-sm text-slate-500">Your role cannot change salary details.</p>
        )}
      </CardBody>
      <ConfirmDialog
        open={confirm}
        title="Delete salary details?"
        message={`Record #${record?.id} for ${year} is deleted. Monthly reports for ${year} cannot be calculated without it.`}
        confirmLabel="Delete"
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          if (!record) return;
          try {
            await teachersApi.deleteSalary(record.id);
            salaryIds.remove(teacher.id, year);
            setRecord(null);
            setValues(EMPTY);
            toast.success('Salary details deleted');
          } catch (err) {
            toast.error('Could not delete', errorMessage(err));
          } finally {
            setConfirm(false);
          }
        }}
      />
    </Card>
  );
}

function MonthlyReportCard({ teacher }: { teacher: Teacher; schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [report, setReport] = useState<PaymentReport | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const valid = /^\d{4}-\d{2}$/.test(month);

  const run = async (key: string, action: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const rows: Array<[string, unknown]> = report
    ? [
        ['Present days', report.present_days],
        ['Earned basic', report.earned_basic_salary],
        ['Gross salary', report.gross_salary],
        ['PF', report.pf_amount],
        ['ESIC', report.esic_amount],
        ['MLWF', report.mlwf_amount],
        ['Professional tax', report.prof_tax_amount],
        ['Total deductions', report.deduction_total],
        ['Net salary', report.net_salary],
      ]
    : [];

  return (
    <Card>
      <CardHeader icon={<Calculator className="h-5 w-5" />} title="Monthly salary report" description="Uses attendance, approved leave, the year's salary details and the school's deduction settings." />
      <CardBody className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <FormField label="Month" className="sm:w-48">
            <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </FormField>
          {can('teacher_profile/teacher_payment_report/create/') && (
            <Button
              variant="outline"
              loading={busy === 'calc'}
              disabled={!valid || !!busy}
              leftIcon={<Calculator className="h-4 w-4" />}
              onClick={() => run('calc', async () => setReport((await teachersApi.createReport(teacher.id, month)).data))}
            >
              Calculate & save
            </Button>
          )}
          {can('teacher_profile/teacher_report/create/') && (
            <Button
              loading={busy === 'pdf'}
              disabled={!valid || !!busy}
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() =>
                run('pdf', async () => {
                  await teachersApi.reportPdf(teacher.id, month);
                  toast.success('Salary slip downloaded');
                })
              }
            >
              Salary slip PDF
            </Button>
          )}
        </div>
        {error && <Alert tone="danger">{error}</Alert>}
        {report && (
          <dl className="grid gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-3">
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium text-slate-500">{label}</dt>
                <dd className="text-sm font-medium text-slate-900">{label === 'Present days' ? String(value ?? '-') : formatCurrency(value as string)}</dd>
              </div>
            ))}
          </dl>
        )}
      </CardBody>
    </Card>
  );
}
