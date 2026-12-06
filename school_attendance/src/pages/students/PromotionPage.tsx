import { useMemo, useState } from 'react';
import { ArrowUpCircle } from 'lucide-react';
import { ROLL_NUMBER_TYPES, studentName, studentsApi, type Student } from '@/api/students';
import { errorMessage } from '@/api/errors';
import { Alert, Badge, Button, Card, CardBody, CardHeader, Combobox, ConfirmDialog, FormField, Input, PageHeader, Select, useToast } from '@/components/ui';
import { DataTable } from '@/components/data';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { StudentTabs } from './StudentTabs';

type Outcome = 'promote' | 'detain' | 'left';

export function PromotionPage() {
  useDocumentTitle('Promotion');
  return <RequireSchool>{(schoolId) => <Promotion schoolId={schoolId} />}</RequireSchool>;
}

/**
 * student_prof/promote/: moves a whole class to next year's classroom. Each student is promoted
 * by default; the user may mark some as detained (repeat the standard) or left (deactivated).
 * Allowed for admins and the class teacher of the "from" class (the backend checks it).
 */
function Promotion({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const classrooms = useClassrooms(schoolId);
  const [fromYear, setFromYear] = useState('');
  const [fromId, setFromId] = useState('');
  const [toYear, setToYear] = useState('');
  const [toId, setToId] = useState('');
  const [detainedTo, setDetainedTo] = useState('');
  const [rollType, setRollType] = useState('surname');
  const [remarks, setRemarks] = useState('');
  const [outcome, setOutcome] = useState<Record<number, Outcome>>({});
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const from = classrooms.find(Number(fromId) || null);
  const students = useAsync(
    async () => (from ? (await studentsApi.byClass(schoolId, from.standard, from.division)).filter((s) => s.is_active && s.academic_year === from.academic_year) : []),
    [schoolId, from?.id],
  );
  const rows: Student[] = students.data ?? [];
  const counts = useMemo(() => {
    const c = { promote: 0, detain: 0, left: 0 };
    rows.forEach((s) => (c[outcome[s.id] ?? 'promote'] += 1));
    return c;
  }, [rows, outcome]);

  const nextYears = classrooms.yearOptions.filter((y) => y.value !== fromYear);
  const detainOptions = classrooms.classroomOptions(toYear || undefined).filter((o) => classrooms.find(Number(o.value))?.standard === from?.standard);

  const submit = async () => {
    if (!from || !toId) return;
    try {
      const ids = (o: Outcome) => rows.filter((s) => (outcome[s.id] ?? 'promote') === o).map((s) => s.id);
      const res = await studentsApi.promote({
        from_classroom: from.id,
        to_classroom: Number(toId),
        detained: ids('detain'),
        left: ids('left'),
        ...(detainedTo ? { detained_to_classroom: Number(detainedTo) } : {}),
        roll_number_type: rollType as 'surname',
        remarks: remarks.trim(),
      });
      setResult(res.message ?? 'Promotion done.');
      toast.success('Promotion done', res.message);
      setOutcome({});
      setConfirm(false);
      students.reload();
      classrooms.reload();
    } catch (err) {
      toast.error('Promotion failed', errorMessage(err));
      setConfirm(false);
    }
  };

  return (
    <>
      <PageHeader title="Promotion" description="Move a class to next year's classroom. Class history, marks, attendance and fees stay with each student." />
      <StudentTabs />
      {result && (
        <Alert tone="success" className="mb-5">
          {result}
        </Alert>
      )}
      <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
        <Card className="h-fit">
          <CardHeader icon={<ArrowUpCircle className="h-5 w-5" />} title="Classes" />
          <CardBody className="space-y-4">
            <FormField label="From year" required>
              <Combobox
                value={fromYear}
                onChange={(v) => {
                  setFromYear(v);
                  setFromId('');
                  setOutcome({});
                }}
                options={classrooms.yearOptions}
                loading={classrooms.loading}
              />
            </FormField>
            <FormField label="From class" required>
              <Combobox
                value={fromId}
                onChange={(v) => {
                  setFromId(v);
                  setOutcome({});
                  setResult(null);
                }}
                options={classrooms.classroomOptions(fromYear || undefined)}
                disabled={!fromYear}
              />
            </FormField>
            <FormField label="To year" required hint="Must be a different (next) academic year.">
              <Combobox
                value={toYear}
                onChange={(v) => {
                  setToYear(v);
                  setToId('');
                  setDetainedTo('');
                }}
                options={nextYears}
              />
            </FormField>
            <FormField label="To class" required hint="Create next year's classrooms first under Classrooms.">
              <Combobox value={toId} onChange={setToId} options={classrooms.classroomOptions(toYear || undefined)} disabled={!toYear} />
            </FormField>
            {counts.detain > 0 && (
              <FormField label="Class for detained students" hint={`Default: ${from?.standard ?? ''} ${from?.division ?? ''} of ${toYear || 'the new year'}.`}>
                <Combobox value={detainedTo} onChange={setDetainedTo} options={detainOptions} clearable placeholder="Default" />
              </FormField>
            )}
            <FormField label="New roll numbers by">
              <Select value={rollType} onChange={(e) => setRollType(e.target.value)} options={ROLL_NUMBER_TYPES} />
            </FormField>
            <FormField label="Remarks">
              <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Annual promotion" />
            </FormField>
            <Button fullWidth disabled={!from || !toId || rows.length === 0} onClick={() => setConfirm(true)}>
              Promote class
            </Button>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={from ? `Students of ${from.standard} - ${from.division} (${from.academic_year})` : 'Students'}
            description="Everyone is promoted unless marked otherwise."
            actions={
              rows.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="success">{counts.promote} promote</Badge>
                  <Badge tone="warning">{counts.detain} detain</Badge>
                  <Badge tone="danger">{counts.left} left</Badge>
                </div>
              )
            }
          />
          <DataTable
            columns={[
              { key: 'roll_number', header: 'Roll', sortValue: (s) => s.roll_number },
              { key: 'name', header: 'Student', render: (s) => studentName(s), sortValue: (s) => studentName(s) },
              {
                key: 'outcome',
                header: 'Outcome',
                render: (s) => (
                  <Select
                    aria-label={`Outcome for ${studentName(s)}`}
                    className="w-36"
                    value={outcome[s.id] ?? 'promote'}
                    onChange={(e) => setOutcome((o) => ({ ...o, [s.id]: e.target.value as Outcome }))}
                    options={[
                      { value: 'promote', label: 'Promote' },
                      { value: 'detain', label: 'Detain' },
                      { value: 'left', label: 'Left school' },
                    ]}
                  />
                ),
              },
            ]}
            rows={rows}
            rowKey={(s) => s.id}
            loading={students.loading}
            error={students.error}
            onRetry={students.reload}
            emptyTitle={from ? 'No active students in this class' : 'Choose a class'}
          />
        </Card>
      </div>

      <ConfirmDialog
        open={confirm}
        title="Promote this class?"
        message={`${counts.promote} promoted, ${counts.detain} detained, ${counts.left} marked as left. Students marked as left are deactivated and their login is turned off. This cannot be undone from the app.`}
        confirmLabel="Promote"
        tone="primary"
        onConfirm={submit}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
}
