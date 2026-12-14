import { useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { classroomIdOf, examsApi } from '@/api/exams';
import { studentName, studentsApi } from '@/api/students';
import { errorMessage } from '@/api/errors';
import { Button, Card, CardBody, CardHeader, Combobox, EmptyState, ErrorState, FormField, IconButton, PageHeader, PageLoader, useToast } from '@/components/ui';
import { DataTable } from '@/components/data';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useMyStudent } from '@/hooks/useAcademics';
import { useAcademicYears, useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ExamTabs } from './ExamTabs';

export function MarksheetsPage() {
  useDocumentTitle('Marksheets');
  const me = useMyStudent();
  return <RequireSchool>{(schoolId) => (me.isStudent ? <MyMarksheet schoolId={schoolId} /> : <ClassMarksheets schoolId={schoolId} />)}</RequireSchool>;
}

/** Downloads the marksheet PDF of a student for an exam (the backend answers 404 when no marks exist). */
function usePdf() {
  const toast = useToast();
  const [busy, setBusy] = useState<number | null>(null);
  const download = async (student: number, exam: number) => {
    setBusy(student);
    try {
      await examsApi.marksheetPdf(student, exam);
    } catch (err) {
      toast.error('Could not create the marksheet', errorMessage(err));
    } finally {
      setBusy(null);
    }
  };
  return { busy, download };
}

function useYearExams(schoolId: number) {
  const years = useAcademicYears(schoolId);
  const exams = useAsync(() => examsApi.exams(schoolId), [schoolId]);
  const [yearLabel, setYearLabel] = useState('');
  const activeLabel = yearLabel || years.current;
  const yearId = years.years.find((y) => y.year_range === activeLabel)?.id ?? null;
  const list = (exams.data ?? []).filter((e) => !yearId || e.year === yearId).sort((a, b) => b.start_date.localeCompare(a.start_date));
  return { years, exams, activeLabel, setYearLabel, list };
}

/** Staff: choose exam and class, then download each student's marksheet. */
function ClassMarksheets({ schoolId }: { schoolId: number }) {
  const y = useYearExams(schoolId);
  const classrooms = useClassrooms(schoolId);
  const papers = useAsync(() => examsApi.examSubjects(schoolId), [schoolId]);
  const [exam, setExam] = useState('');
  const [classId, setClassId] = useState('');
  const room = classrooms.find(Number(classId) || null);
  const students = useAsync(
    async () => (room ? (await studentsApi.byClass(schoolId, room.standard, room.division, room.academic_year)).filter((s) => s.is_active && (!s.classroom || s.classroom === room.id)) : []),
    [schoolId, room?.id],
  );
  const pdf = usePdf();
  const hasPapers = (papers.data ?? []).some((p) => p.exam === Number(exam) && classroomIdOf(p.classroom) === room?.id);
  const rows = (students.data ?? []).slice().sort((a, b) => String(a.roll_number).localeCompare(String(b.roll_number), 'en', { numeric: true }));

  return (
    <>
      <PageHeader title="Marksheets" description="Marksheet PDF per student and exam (all papers of the exam with totals and percentage)." />
      <ExamTabs />
      <Card className="mb-5">
        <CardBody className="grid gap-4 sm:grid-cols-3">
          <FormField label="Academic year">
            <Combobox
              value={y.activeLabel}
              onChange={(v) => {
                y.setYearLabel(v);
                setExam('');
                setClassId('');
              }}
              options={y.years.options}
            />
          </FormField>
          <FormField label="Exam">
            <Combobox value={exam} onChange={setExam} options={y.list.map((e) => ({ value: String(e.id), label: e.name }))} loading={y.exams.loading} />
          </FormField>
          <FormField label="Class">
            <Combobox value={classId} onChange={setClassId} options={classrooms.classroomOptions(y.activeLabel || undefined)} loading={classrooms.loading} />
          </FormField>
        </CardBody>
      </Card>
      {!exam || !room ? (
        <Card>
          <EmptyState icon={<FileText className="h-6 w-6" />} title="Choose an exam and a class" />
        </Card>
      ) : (
        <Card>
          <CardHeader
            title={`Class ${room.standard} - ${room.division}`}
            description={hasPapers ? 'A student without marks for this exam gets a "no marks" message instead of a PDF.' : 'This class has no papers for this exam yet.'}
          />
          <DataTable
            columns={[
              { key: 'roll_number', header: 'Roll', sortValue: (s) => s.roll_number },
              { key: 'name', header: 'Student', render: (s) => studentName(s), sortValue: (s) => studentName(s) },
            ]}
            rows={rows}
            rowKey={(s) => s.id}
            loading={students.loading}
            error={students.error}
            onRetry={students.reload}
            emptyTitle="No active students"
            actions={(s) => (
              <IconButton
                label="Marksheet PDF"
                tone="primary"
                icon={pdf.busy === s.id ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Download className="h-4 w-4" />}
                disabled={pdf.busy !== null}
                onClick={() => pdf.download(s.id, Number(exam))}
              />
            )}
          />
        </Card>
      )}
    </>
  );
}

/** Student portal: own marksheet PDF per exam. */
function MyMarksheet({ schoolId }: { schoolId: number }) {
  const me = useMyStudent();
  const y = useYearExams(schoolId);
  const pdf = usePdf();
  if (me.loading) return <PageLoader />;
  if (me.error || !me.data) return <ErrorState message={me.error ?? 'Your student record could not be loaded.'} onRetry={me.reload} />;
  const s = me.data;
  return (
    <>
      <PageHeader title="My marksheet" description={`Class ${s.standard} - ${s.division} · ${s.academic_year}`} />
      <ExamTabs />
      <Card>
        <CardHeader
          title="Exams"
          actions={<Combobox className="w-40" value={y.activeLabel} onChange={y.setYearLabel} options={y.years.options} placeholder="Academic year" />}
        />
        <DataTable
          columns={[
            { key: 'name', header: 'Exam' },
            { key: 'dates', header: 'Dates', render: (e) => `${e.start_date} – ${e.end_date}` },
          ]}
          rows={y.list}
          rowKey={(e) => e.id}
          loading={y.exams.loading}
          error={y.exams.error}
          onRetry={y.exams.reload}
          emptyTitle="No exams"
          actions={(e) => (
            <Button size="sm" variant="outline" loading={pdf.busy === s.id} disabled={pdf.busy !== null} leftIcon={<Download className="h-4 w-4" />} onClick={() => pdf.download(s.id, e.id)}>
              PDF
            </Button>
          )}
        />
      </Card>
    </>
  );
}
