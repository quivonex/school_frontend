import { useState } from 'react';
import { Repeat } from 'lucide-react';
import { teachersApi, type RolloverSummary } from '@/api/teachers';
import { errorMessage } from '@/api/errors';
import { Alert, Button, Card, CardBody, CardHeader, Checkbox, Combobox, ConfirmDialog, FormField, PageHeader } from '@/components/ui';
import { RequireSchool } from '@/school/RequireSchool';
import { useAcademicYears } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { TeacherTabs } from './TeacherTabs';

export function TeacherRolloverPage() {
  useDocumentTitle('Year rollover');
  return <RequireSchool>{(schoolId) => <Rollover schoolId={schoolId} />}</RequireSchool>;
}

const OPTIONS = [
  { key: 'copy_class_teachers', label: 'Copy class teachers', description: "5 A's class teacher becomes the class teacher of next year's 5 A (if it has none)." },
  { key: 'copy_subject_assignments', label: 'Copy subject assignments', description: 'Teacher-subject-class rows are copied to the matching new classes.' },
  { key: 'reset_leave', label: 'Reset leave balances', description: 'From the leave policy of each role, with the carry-forward setting.' },
  { key: 'copy_salary', label: 'Copy salary details', description: "Next year's salary record is copied from this year's." },
] as const;
type Flag = (typeof OPTIONS)[number]['key'];

/** teacher_profile/year_rollover/ (admin): safe to run twice, already rolled-over teachers are skipped. */
function Rollover({ schoolId }: { schoolId: number }) {
  const years = useAcademicYears(schoolId);
  const [fromYear, setFromYear] = useState('');
  const [toYear, setToYear] = useState('');
  const [flags, setFlags] = useState<Record<Flag, boolean>>({ copy_class_teachers: true, copy_subject_assignments: true, reset_leave: true, copy_salary: true });
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<RolloverSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const from = fromYear || years.current;
  const ready = from && toYear && from !== toYear;

  return (
    <>
      <PageHeader title="Year rollover" description="Carry teachers into the next academic year. Create next year's classrooms first." />
      <TeacherTabs />
      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader icon={<Repeat className="h-5 w-5" />} title="Rollover" />
          <CardBody className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="From year" required>
                <Combobox value={from} onChange={setFromYear} options={years.options} loading={years.loading} />
              </FormField>
              <FormField label="To year" required>
                <Combobox value={toYear} onChange={setToYear} options={years.options.filter((o) => o.value !== from)} loading={years.loading} />
              </FormField>
            </div>
            <div className="space-y-3">
              {OPTIONS.map((o) => (
                <Checkbox key={o.key} label={o.label} description={o.description} checked={flags[o.key]} onChange={(e) => setFlags((f) => ({ ...f, [o.key]: e.target.checked }))} />
              ))}
            </div>
            {error && <Alert tone="danger">{error}</Alert>}
            <Button disabled={!ready} onClick={() => setConfirm(true)} leftIcon={<Repeat className="h-4 w-4" />}>
              Run rollover
            </Button>
          </CardBody>
        </Card>
        {result && (
          <Card className="h-fit">
            <CardHeader title="Result" description={`${from} → ${toYear}`} />
            <CardBody className="space-y-3 text-sm">
              <dl className="grid grid-cols-2 gap-3">
                {(
                  [
                    ['Class teachers copied', result.class_teachers_copied],
                    ['Subject assignments copied', result.subject_assignments_copied],
                    ['Leave balances reset', result.leave_reset],
                    ['Salary records copied', result.salary_copied],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-slate-50 p-3">
                    <dt className="text-xs text-slate-500">{label}</dt>
                    <dd className="text-lg font-semibold text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>
              {result.classes_without_next_year?.length > 0 && (
                <Alert tone="warning">No classroom next year for: {result.classes_without_next_year.join(', ')}.</Alert>
              )}
              {result.teachers_without_leave_policy?.length > 0 && (
                <Alert tone="warning">{result.teachers_without_leave_policy.length} teacher(s) have no leave policy for their role (Setup → Leave policies).</Alert>
              )}
              {result.teachers_already_rolled_over?.length > 0 && <Alert tone="info">{result.teachers_already_rolled_over.length} teacher(s) were already rolled over and were skipped.</Alert>}
            </CardBody>
          </Card>
        )}
      </div>
      <ConfirmDialog
        open={confirm}
        tone="primary"
        title="Run the year rollover?"
        message={`From ${from} to ${toYear}. Teachers already rolled over are skipped, so running it again is safe.`}
        confirmLabel="Run"
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          setError(null);
          try {
            const res = await teachersApi.rollover({ from_year: from, to_year: toYear, school: schoolId, ...flags });
            setResult(res.data);
          } catch (err) {
            setError(errorMessage(err));
          } finally {
            setConfirm(false);
          }
        }}
      />
    </>
  );
}
