import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Save, Users } from 'lucide-react';
import { classroomIdOf, examsApi, type MarksPayload } from '@/api/exams';
import { errorMessage } from '@/api/errors';
import { Alert, Button, Card, CardBody, Combobox, EmptyState, ErrorState, FormField, PageHeader, PageLoader, useToast } from '@/components/ui';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useAssignments, useMyTeacherId, useSubjects } from '@/hooks/useAcademics';
import { useAcademicYears, useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';
import { marksError } from './examRules';
import { ExamTabs } from './ExamTabs';

export function MarksEntryPage() {
  useDocumentTitle('Marks entry');
  return <RequireSchool>{(schoolId) => <MarksEntry schoolId={schoolId} />}</RequireSchool>;
}

const key = (student: number, paper: number) => `${student}|${paper}`;

/**
 * Marks of one class in one subject of one exam: a row per student, a column per paper
 * (e.g. Theory / Practical). Teachers may enter marks only as class teacher or subject teacher
 * (backend rule); the subject list is limited the same way.
 */
function MarksEntry({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const myTeacherId = useMyTeacherId();
  const years = useAcademicYears(schoolId);
  const classrooms = useClassrooms(schoolId);
  const subjects = useSubjects(schoolId);
  const assignments = useAssignments(schoolId);
  const examsQuery = useAsync(async () => {
    const [exams, papers] = await Promise.all([examsApi.exams(schoolId), examsApi.examSubjects(schoolId)]);
    return { exams, papers };
  }, [schoolId]);
  const [yearLabel, setYearLabel] = useState('');
  const [exam, setExam] = useState('');
  const [classId, setClassId] = useState('');
  const [subject, setSubject] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const activeLabel = yearLabel || years.current;
  const yearId = years.years.find((y) => y.year_range === activeLabel)?.id ?? null;
  const yearExams = (examsQuery.data?.exams ?? []).filter((e) => !yearId || e.year === yearId);
  const room = classrooms.find(Number(classId) || null);
  const classPapers = (examsQuery.data?.papers ?? []).filter((p) => p.exam === Number(exam) && classroomIdOf(p.classroom) === room?.id);
  const isClassTeacher = !!room && !!myTeacherId && room.class_teacher === myTeacherId;
  const mySubjects = myTeacherId && room ? new Set(assignments.ofClass(room.id).filter((a) => a.teacher === myTeacherId).map((a) => a.subject)) : null;
  const subjectIds = Array.from(new Set(classPapers.flatMap((p) => p.subjects))).filter((id) => !myTeacherId || isClassTeacher || mySubjects?.has(id));
  const subjectOptions = subjectIds.map((id) => ({ value: String(id), label: subjects.name(id) })).sort((a, b) => a.label.localeCompare(b.label));

  const ready = !!(exam && room && subject);
  const table = useAsync(
    async () => (ready && room ? examsApi.marksTable({ school: schoolId, standard: room.standard, division: room.division, exam: Number(exam), subject: Number(subject) }) : null),
    [ready, room?.id, exam, subject],
  );
  const papers = useMemo(() => (table.data?.exam_subject_data ?? []).slice().sort((a, b) => a.name.localeCompare(b.name)), [table.data]);
  const students = useMemo(
    () =>
      (table.data?.student_data ?? [])
        .slice()
        .sort((a, b) => String(a.roll_number ?? '').localeCompare(String(b.roll_number ?? ''), 'en', { numeric: true }) || a.first_name.localeCompare(b.first_name)),
    [table.data],
  );

  useEffect(() => {
    const initial: Record<string, string> = {};
    const paperIds = new Set(papers.map((p) => p.id));
    for (const row of table.data?.marks_entries_data ?? []) {
      for (const m of row.marks) if (paperIds.has(m.exam_subject) && m.subject === Number(subject)) initial[key(row.student_id, m.exam_subject)] = String(m.marks_obtained);
    }
    setValues(initial);
    setSaved(initial);
    setSaveError(null);
  }, [table.data, papers, subject]);

  const errors = useMemo(() => {
    const out: Record<string, string> = {};
    for (const s of students) for (const p of papers) {
      const e = marksError(values[key(s.id, p.id)] ?? '', p.total_marks);
      if (e) out[key(s.id, p.id)] = e;
    }
    return out;
  }, [values, students, papers]);
  const changed = Object.keys(values).filter((k) => (values[k] ?? '') !== (saved[k] ?? '') && values[k] !== '');
  const cleared = Object.keys(saved).filter((k) => saved[k] !== '' && (values[k] ?? '') === '');
  const errorCount = Object.keys(errors).length;
  const maxTotal = papers.reduce((sum, p) => sum + p.total_marks, 0);

  const save = async () => {
    if (errorCount) return setSaveError('Fix the highlighted marks first.');
    const byStudent = new Map<number, MarksPayload>();
    for (const k of changed) {
      const [studentId, paperId] = k.split('|').map(Number);
      const entry = byStudent.get(studentId) ?? { student_id: studentId, subjects: [] };
      entry.subjects.push({ exam_subject_id: paperId, subject_id: Number(subject), marks_obtained: Number(values[k]) });
      byStudent.set(studentId, entry);
    }
    setBusy(true);
    setSaveError(null);
    try {
      await examsApi.saveMarks(Number(exam), Array.from(byStudent.values()));
      toast.success('Marks saved', `${changed.length} mark${changed.length === 1 ? '' : 's'} saved.`);
      table.reload();
    } catch (err) {
      setSaveError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // Enter moves to the same column on the next row, for fast typing.
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>, row: number, col: number) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const next = document.querySelector<HTMLInputElement>(`[data-cell="${row + 1}-${col}"]`);
    next?.focus();
    next?.select();
  };

  return (
    <>
      <PageHeader title="Marks entry" description="Enter marks by class and subject. Empty cells are not saved." />
      <ExamTabs />
      <Card className="mb-5">
        <CardBody className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label="Academic year">
            <Combobox
              value={activeLabel}
              onChange={(v) => {
                setYearLabel(v);
                setExam('');
                setClassId('');
                setSubject('');
              }}
              options={years.options}
            />
          </FormField>
          <FormField label="Exam">
            <Combobox
              value={exam}
              onChange={(v) => {
                setExam(v);
                setSubject('');
              }}
              options={yearExams.map((e) => ({ value: String(e.id), label: e.name }))}
              loading={examsQuery.loading}
            />
          </FormField>
          <FormField label="Class">
            <Combobox
              value={classId}
              onChange={(v) => {
                setClassId(v);
                setSubject('');
              }}
              options={classrooms.classroomOptions(activeLabel || undefined)}
              loading={classrooms.loading}
            />
          </FormField>
          <FormField label="Subject" hint={myTeacherId && room && !isClassTeacher ? 'Your subjects in this class.' : undefined}>
            <Combobox value={subject} onChange={setSubject} options={subjectOptions} disabled={!exam || !room} emptyText={exam && room ? 'No papers for this class' : undefined} />
          </FormField>
        </CardBody>
      </Card>

      {!ready ? (
        <Card>
          <EmptyState icon={<Users className="h-6 w-6" />} title="Choose an exam, class and subject" description="Papers are set up on the exam's page." />
        </Card>
      ) : table.loading ? (
        <PageLoader />
      ) : table.error ? (
        <ErrorState message={table.error} onRetry={table.reload} />
      ) : papers.length === 0 ? (
        <Card>
          <EmptyState title="No paper for this subject" description="Add a paper (exam subject) for this class and subject on the exam's page." />
        </Card>
      ) : students.length === 0 ? (
        <Card>
          <EmptyState title="No active students in this class" />
        </Card>
      ) : (
        <Card>
          {saveError && (
            <Alert tone="danger" className="m-4 mb-0">
              {saveError}
            </Alert>
          )}
          {cleared.length > 0 && (
            <Alert tone="warning" className="m-4 mb-0">
              {cleared.length} saved mark(s) were emptied. The backend cannot delete marks, so they keep their old value.
            </Alert>
          )}
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[32rem] text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Roll</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Student</th>
                  {papers.map((p) => (
                    <th key={p.id} className="px-3 py-2.5 text-left font-semibold">
                      {p.name}
                      <span className="block font-normal normal-case text-slate-400">out of {p.total_marks}</span>
                    </th>
                  ))}
                  {papers.length > 1 && <th className="px-4 py-2.5 text-right font-semibold">Total / {maxTotal}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s, row) => {
                  const total = papers.reduce((sum, p) => sum + (Number(values[key(s.id, p.id)]) || 0), 0);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2 text-slate-500">{s.roll_number || '-'}</td>
                      <td className="px-4 py-2 font-medium text-slate-900">{[s.first_name, s.last_name].filter(Boolean).join(' ')}</td>
                      {papers.map((p, col) => {
                        const k = key(s.id, p.id);
                        const err = errors[k];
                        const dirty = (values[k] ?? '') !== (saved[k] ?? '');
                        return (
                          <td key={p.id} className="px-3 py-1.5">
                            <input
                              data-cell={`${row}-${col}`}
                              aria-label={`${s.first_name} ${p.name}`}
                              inputMode="numeric"
                              value={values[k] ?? ''}
                              onChange={(e) => setValues((cur) => ({ ...cur, [k]: e.target.value.trim() }))}
                              onKeyDown={(e) => onKeyDown(e, row, col)}
                              className={cn(
                                'h-9 w-20 rounded-lg border px-2 text-sm focus:outline-none focus:ring-2',
                                err ? 'border-red-400 focus:ring-red-200' : dirty ? 'border-primary-400 bg-primary-50/40 focus:ring-primary-200' : 'border-slate-300 focus:ring-primary-200',
                              )}
                            />
                            {err && <span className="block text-[11px] text-red-600">{err}</span>}
                          </td>
                        );
                      })}
                      {papers.length > 1 && <td className="px-4 py-2 text-right font-medium text-slate-900">{total}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
            <p className="text-sm text-slate-500">
              {changed.length ? `${changed.length} unsaved change${changed.length === 1 ? '' : 's'}` : 'No changes'}
              {errorCount > 0 && <span className="text-red-600"> · {errorCount} to fix</span>}
            </p>
            <Button leftIcon={<Save className="h-4 w-4" />} loading={busy} disabled={changed.length === 0 || errorCount > 0} onClick={save}>
              Save marks
            </Button>
          </div>
        </Card>
      )}
    </>
  );
}
