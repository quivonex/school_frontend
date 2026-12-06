import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { CalendarDays, Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { classroomIdOf, examsApi, type ExamSubject, type ExamTimetableRow } from '@/api/exams';
import { errorMessage } from '@/api/errors';
import { Badge, Button, Card, CardHeader, ConfirmDialog, ErrorState, IconButton, PageHeader, PageLoader, useToast } from '@/components/ui';
import { DataTable } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useSubjects, subjectColor } from '@/hooks/useAcademics';
import { useAcademicYears, useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';
import { todayIso } from '@/pages/homework/homeworkRules';
import { hhmm } from '@/pages/timetable/gridLayout';
import { EXAM_STATUS_LABEL, EXAM_STATUS_TONE, examStatus } from './examRules';
import { ExamFormModal } from './ExamsPage';
import { ExamTabs } from './ExamTabs';
import { PaperDateEditor } from './PaperDateEditor';
import { PaperEditor } from './PaperEditor';

export function ExamDetailPage() {
  return <RequireSchool>{(schoolId) => <ExamDetail schoolId={schoolId} />}</RequireSchool>;
}

/** One exam: its papers (exam subjects) per class and its timetable. */
function ExamDetail({ schoolId }: { schoolId: number }) {
  const { id } = useParams();
  const examId = Number(id);
  const toast = useToast();
  const { can } = usePermissions();
  const years = useAcademicYears(schoolId);
  const classrooms = useClassrooms(schoolId);
  const subjects = useSubjects(schoolId);
  const examQuery = useAsync(() => examsApi.getExam(examId), [examId]);
  const papersQuery = useAsync(async () => (await examsApi.examSubjects(schoolId)).filter((p) => p.exam === examId), [schoolId, examId]);
  const timetableQuery = useAsync(() => examsApi.filterTimetable({ school: schoolId, is_active: true }), [schoolId]);
  const [editingExam, setEditingExam] = useState(false);
  const [paper, setPaper] = useState<ExamSubject | 'new' | null>(null);
  const [deletingPaper, setDeletingPaper] = useState<ExamSubject | null>(null);
  const [row, setRow] = useState<ExamTimetableRow | 'new' | null>(null);
  const exam = examQuery.data;
  useDocumentTitle(exam?.name ?? 'Exam');

  const yearLabel = years.years.find((y) => y.id === exam?.year)?.year_range ?? '';
  const yearRooms = useMemo(() => classrooms.rows.filter((c) => !yearLabel || c.academic_year === yearLabel), [classrooms.rows, yearLabel]);
  const papers = useMemo(
    () =>
      (papersQuery.data ?? [])
        .map((p) => {
          const c = classrooms.find(classroomIdOf(p.classroom));
          return { ...p, className: c ? `${c.standard} - ${c.division}` : '-', sortKey: c ? `${c.standard.padStart(4, '0')}${c.division}` : '' };
        })
        .sort((a, b) => a.sortKey.localeCompare(b.sortKey, 'en', { numeric: true }) || a.name.localeCompare(b.name)),
    [papersQuery.data, classrooms],
  );
  const examRows = useMemo(
    () =>
      (timetableQuery.data ?? [])
        .filter((r) => r.exam === examId)
        .sort((a, b) => String(a.exam_date).localeCompare(String(b.exam_date)) || String(a.start_time).localeCompare(String(b.start_time))),
    [timetableQuery.data, examId],
  );

  if (examQuery.loading) return <PageLoader />;
  if (examQuery.error || !exam) return <ErrorState message={examQuery.error ?? 'Exam not found.'} onRetry={examQuery.reload} />;
  if (exam.school !== null && exam.school !== schoolId) return <ErrorState message="This exam belongs to another school." />;
  const st = examStatus(exam, todayIso());

  return (
    <>
      <PageHeader
        title={exam.name}
        description={`${formatDate(exam.start_date)} – ${formatDate(exam.end_date)}${yearLabel ? ` · ${yearLabel}` : ''}`}
        actions={
          can('marksheet/exam_update/') && (
            <Button variant="outline" leftIcon={<Pencil className="h-4 w-4" />} onClick={() => setEditingExam(true)}>
              Edit exam
            </Button>
          )
        }
      />
      <ExamTabs />
      <div className="mb-5 flex flex-wrap gap-2">
        <Badge tone={EXAM_STATUS_TONE[st]}>{EXAM_STATUS_LABEL[st]}</Badge>
        <Badge>{papers.length} papers</Badge>
        <Badge>{examRows.length} timetable entries</Badge>
      </div>

      <div className="space-y-5">
        <Card>
          <CardHeader
            icon={<Layers className="h-5 w-5" />}
            title="Papers"
            description="Exam subjects per class: name, subjects and total marks. Marks are entered against these."
            actions={
              can('marksheet/examsub_create/') && (
                <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setPaper('new')}>
                  Add paper
                </Button>
              )
            }
          />
          <DataTable
            columns={[
              { key: 'className', header: 'Class', sortValue: (p) => p.sortKey, render: (p) => <span className="font-medium text-slate-900">{p.className}</span> },
              { key: 'name', header: 'Paper', sortValue: (p) => p.name, render: (p) => `${p.name}${p.exam_type ? ` · ${p.exam_type}` : ''}` },
              {
                key: 'subjects',
                header: 'Subjects',
                render: (p) => (
                  <span className="flex flex-wrap gap-1">
                    {p.subjects.map((s) => (
                      <span key={s} className={cn('rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset', subjectColor(s))}>
                        {subjects.name(s)}
                      </span>
                    ))}
                  </span>
                ),
              },
              { key: 'total_marks', header: 'Marks', align: 'right', sortValue: (p) => p.total_marks },
            ]}
            rows={papers}
            rowKey={(p) => p.id}
            loading={papersQuery.loading || classrooms.loading}
            error={papersQuery.error}
            onRetry={papersQuery.reload}
            emptyTitle="No papers yet"
            actions={(p) => (
              <>
                {can('marksheet/examsub_update/') && <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => setPaper(p)} />}
                {can('marksheet/examsub_delete/') && <IconButton label="Delete" tone="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeletingPaper(p)} />}
              </>
            )}
          />
        </Card>

        <Card>
          <CardHeader
            icon={<CalendarDays className="h-5 w-5" />}
            title="Exam timetable"
            description="Date and time of each paper, by standard."
            actions={
              can('marksheet/timetable_create/') && (
                <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setRow('new')} disabled={papers.length === 0}>
                  Add to timetable
                </Button>
              )
            }
          />
          <ExamTimetableTable
            rows={examRows}
            loading={timetableQuery.loading}
            error={timetableQuery.error}
            onRetry={timetableQuery.reload}
            subjectName={subjects.name}
            paperName={(pid) => papers.find((p) => p.id === pid)?.name ?? ''}
            onEdit={can('marksheet/timetable_update/') ? setRow : undefined}
          />
        </Card>
      </div>

      <ExamFormModal
        schoolId={schoolId}
        exam={editingExam ? exam : null}
        yearOptions={years.years.map((y) => ({ value: String(y.id), label: y.year_range }))}
        defaultYear={exam.year}
        onClose={() => setEditingExam(false)}
        onSaved={() => {
          setEditingExam(false);
          examQuery.reload();
          toast.success('Exam updated');
        }}
      />
      <PaperEditor
        schoolId={schoolId}
        exam={exam}
        paper={paper}
        classrooms={yearRooms}
        subjectOptions={subjects.options()}
        onClose={() => setPaper(null)}
        onSaved={() => {
          setPaper(null);
          papersQuery.reload();
        }}
      />
      <PaperDateEditor
        schoolId={schoolId}
        exam={exam}
        row={row}
        papers={papersQuery.data ?? []}
        classrooms={classrooms.rows}
        allRows={timetableQuery.data ?? []}
        subjectName={subjects.name}
        onClose={() => setRow(null)}
        onSaved={() => {
          setRow(null);
          timetableQuery.reload();
        }}
      />
      <ConfirmDialog
        open={deletingPaper !== null}
        title="Delete this paper?"
        message="The paper is marked inactive. Marks already entered for it are kept but no longer shown in marks entry."
        confirmLabel="Delete"
        onCancel={() => setDeletingPaper(null)}
        onConfirm={async () => {
          if (!deletingPaper) return;
          try {
            await examsApi.deleteExamSubject(deletingPaper.id);
            toast.success('Paper deleted');
            papersQuery.reload();
          } catch (err) {
            toast.error('Could not delete', errorMessage(err));
          } finally {
            setDeletingPaper(null);
          }
        }}
      />
    </>
  );
}

/** Exam timetable rows (date, time, standard, subject, paper, marks). */
export function ExamTimetableTable({
  rows,
  loading,
  error,
  onRetry,
  subjectName,
  paperName,
  examName,
  onEdit,
}: {
  rows: ExamTimetableRow[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  subjectName: (id: number) => string;
  paperName?: (examSubjectId: number) => string;
  examName?: (examId: number) => string;
  onEdit?: (row: ExamTimetableRow) => void;
}) {
  return (
    <DataTable
      columns={[
        {
          key: 'exam_date',
          header: 'Date',
          sortValue: (r) => r.exam_date ?? '',
          render: (r) => (
            <div>
              <p className="font-medium text-slate-900">{formatDate(r.exam_date)}</p>
              <p className="text-xs text-slate-500">{r.exam_date ? new Date(`${r.exam_date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long' }) : ''}</p>
            </div>
          ),
        },
        { key: 'time', header: 'Time', render: (r) => `${hhmm(r.start_time)}–${hhmm(r.end_time)}` },
        ...(examName ? [{ key: 'exam', header: 'Exam', render: (r: ExamTimetableRow) => examName(r.exam) }] : []),
        { key: 'standard', header: 'Standard', sortValue: (r) => r.standard ?? '' },
        {
          key: 'subject',
          header: 'Subject',
          render: (r) => (
            <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset', subjectColor(r.subject))}>{r.subject ? subjectName(r.subject) : '-'}</span>
          ),
        },
        ...(paperName ? [{ key: 'paper', header: 'Paper', hideOnMobile: true, render: (r: ExamTimetableRow) => (r.exam_subject ? paperName(r.exam_subject) || '-' : '-') }] : []),
        { key: 'total_marks', header: 'Marks', align: 'right', hideOnMobile: true },
      ]}
      rows={rows}
      rowKey={(r) => r.id}
      loading={loading}
      error={error}
      onRetry={onRetry}
      emptyTitle="No timetable entries"
      actions={onEdit ? (r) => <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => onEdit(r)} /> : undefined}
    />
  );
}
