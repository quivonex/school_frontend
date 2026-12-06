import { useEffect, useState } from 'react';
import { FolderOpen, Percent, Save } from 'lucide-react';
import { teachersApi, type Deductions } from '@/api/teachers';
import { errorMessage } from '@/api/errors';
import { Alert, Button, Card, CardBody, CardHeader, FormField, Input, PageHeader, PageLoader, useToast } from '@/components/ui';
import { EntityFields, rulesFrom, type FieldDef } from '@/components/form/EntityForm';
import { useForm } from '@/components/form/useForm';
import { RequireSchool } from '@/school/RequireSchool';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { str } from '@/utils/format';
import { decimal } from '@/utils/validators';
import { deductionIds } from './recordIds';
import { TeacherTabs } from './TeacherTabs';

const percent = (v: string) => (v && (Number(v) < 0 || Number(v) > 100) ? 'Enter 0 to 100.' : null);
const FIELDS: FieldDef[] = [
  { name: 'pf', label: 'Provident fund (%)', required: true, inputMode: 'decimal', validators: [decimal, percent] },
  { name: 'esic', label: 'ESIC (%)', required: true, inputMode: 'decimal', validators: [decimal, percent] },
  { name: 'mlwf', label: 'MLWF (%)', required: true, inputMode: 'decimal', validators: [decimal, percent] },
  { name: 'prof_tax', label: 'Professional tax (%)', required: true, inputMode: 'decimal', validators: [decimal, percent] },
];

export function DeductionsPage() {
  useDocumentTitle('Salary deductions');
  return <RequireSchool>{(schoolId) => <DeductionSettings schoolId={schoolId} />}</RequireSchool>;
}

/**
 * The school's salary deduction percentages (school_brochure/pf_deduction/*), used by the monthly
 * salary report and PDF. The PDF reads exactly one record per school, so create it only once.
 * There is no list endpoint: the id is remembered in this browser, or opened by id.
 */
function DeductionSettings({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const [record, setRecord] = useState<Deductions | null>(null);
  const [loading, setLoading] = useState(() => deductionIds.get(schoolId) !== null);
  const [openId, setOpenId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const form = useForm<Record<string, string>>({
    initialValues: { pf: '12', esic: '0.75', mlwf: '0', prof_tax: '0' },
    rules: rulesFrom(FIELDS),
    onSubmit: async (v) => {
      const payload = { school: schoolId, pf: Number(v.pf), esic: Number(v.esic), mlwf: Number(v.mlwf), prof_tax: Number(v.prof_tax) };
      const saved = record ? await teachersApi.updateDeductions({ ...payload, id: record.id }) : await teachersApi.createDeductions(payload);
      deductionIds.set(schoolId, saved.id);
      setRecord(saved);
      toast.success('Deduction settings saved', `Record #${saved.id}`);
    },
  });
  const { setValues } = form;

  const open = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const r = await teachersApi.getDeductions(id);
      if (r.school !== null && r.school !== schoolId) throw new Error(`Record #${id} belongs to another school.`);
      deductionIds.set(schoolId, r.id);
      setRecord(r);
      setValues({ pf: str(r.pf), esic: str(r.esic), mlwf: str(r.mlwf), prof_tax: str(r.prof_tax) });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const known = deductionIds.get(schoolId);
    if (known) void open(known);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolId]);

  return (
    <>
      <PageHeader title="Salary deductions" description="Percentages applied to the gross salary in the monthly salary report." />
      <TeacherTabs />
      {loading ? (
        <PageLoader />
      ) : (
        <Card className="max-w-2xl">
          <CardHeader icon={<Percent className="h-5 w-5" />} title="Deduction settings" description={record ? `Record #${record.id}` : 'Not opened yet.'} />
          <CardBody className="space-y-4">
            {error && <Alert tone="danger">{error}</Alert>}
            {!record && (
              <>
                <Alert tone="info">If this school already has settings, open them by ID instead of creating new ones (the salary PDF needs exactly one).</Alert>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <FormField label="Settings record ID" className="flex-1">
                    <Input value={openId} onChange={(e) => setOpenId(e.target.value.replace(/\D/g, ''))} inputMode="numeric" />
                  </FormField>
                  <Button variant="outline" disabled={!openId} leftIcon={<FolderOpen className="h-4 w-4" />} onClick={() => open(Number(openId))}>
                    Open
                  </Button>
                </div>
              </>
            )}
            <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
              {form.errors._form && <Alert tone="danger">{form.errors._form}</Alert>}
              <EntityFields fields={FIELDS} values={form.values} errors={form.errors as Record<string, string>} setValue={form.setValue} />
              <Button type="submit" loading={form.submitting} leftIcon={<Save className="h-4 w-4" />}>
                {record ? 'Save changes' : 'Create settings'}
              </Button>
            </form>
          </CardBody>
        </Card>
      )}
    </>
  );
}
