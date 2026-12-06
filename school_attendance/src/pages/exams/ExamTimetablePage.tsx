import { useMemo, useState } from 'react';
import type { Filters } from '@/api/schools';
import { examsApi } from '@/api/exams';
import { Combobox, ErrorState, Input, PageHeader, PageLoader } from '@/components/ui';
import { TableCard } from '@/components/data';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useMyStudent, useSubjects } from '@/hooks/useAcademics';
import { useAcademicYears, useClassrooms } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { usePermissions } from '@/auth/useAuth';
import { ExamTimetableTable } from './ExamDetailPage';
import { ExamTabs } from './ExamTabs';

export function ExamTimetablePage() {
  useDocumentTitle('Exam timetable');
  return <RequireSchool>{(schoolId) => <ExamTimetable schoolId={schoolId} />}</RequireSchool>;
}

/** Exam timetable across exams, with filters. Students see their own standard only. */
function ExamTimetable({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const me = useMyStudent();
  const years = useAcademicYears(schoolId);
  const classrooms = useClassrooms(can('school_class/retrieve_all_classroom/') ? schoolId : null);
  const subjects = useSubjects(schoolId);
  const exams = useAsync(() => examsApi.exams(schoolId), [schoolId]);
  const [yearLabel, setYearLabel] = useState('');
  const [exam, setExam] = useState('');
  const [standard, setStandard] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const activeLabel = yearLabel || years.current;
  const yearId = years.years.find((y) => y.year_range === activeLabel)?.id ?? null;
  const yearExams = useMemo(() => (exams.data ?? []).filter((e) => !yearId || e.year === yearId).sort((a, b) => a.start_date.localeCompare(b.start_date)), [exams.data, yearId]);
  const fixedStandard = me.isStudent ? (me.data?.standard ?? '') : '';
  const activeStandard = fixedStandard || standard;

  const filters: Filters = { school: schoolId, is_active: true };
  if (exam) filters.exam = Number(exam);
  if (activeStandard) filters.standard = activeStandard;
  if (from) filters.exam_date__gte = from;
  if (to) filters.exam_date__lte = to;
  const query = useAsync(() => examsApi.filterTimetable(filters), [schoolId, exam, activeStandard, from, to]);
  const rows = useMemo(() => {
    const ids = new Set(yearExams.map((e) => e.id));
    return (query.data ?? [])
      .filter((r) => exam || ids.has(r.exam))
      .sort((a, b) => String(a.exam_date).localeCompare(String(b.exam_date)) || String(a.start_time).localeCompare(String(b.start_time)));
  }, [query.data, yearExams, exam]);

  if (me.isStudent && me.loading) return <PageLoader />;
  if (me.isStudent && (me.error || !me.data)) return <ErrorState message={me.error ?? 'Your student record could not be loaded.'} onRetry={me.reload} />;

  return (
    <>
      <PageHeader title="Exam timetable" description={fixedStandard ? `Standard ${fixedStandard}` : 'Dates and times of every paper.'} />
      <ExamTabs />
      <TableCard
        toolbar={
          <>
            <Combobox
              className="w-full sm:w-40"
              value={activeLabel}
              onChange={(v) => {
                setYearLabel(v);
                setExam('');
              }}
              options={years.options}
              placeholder="Academic year"
            />
            <Combobox className="w-full sm:w-52" value={exam} onChange={setExam} options={yearExams.map((e) => ({ value: String(e.id), label: e.name, description: `${e.start_date} – ${e.end_date}` }))} placeholder="All exams" clearable />
            {!fixedStandard && (
              <Combobox className="w-full sm:w-32" value={standard} onChange={setStandard} options={classrooms.standardOptions(activeLabel || undefined)} placeholder="Standard" clearable />
            )}
            <div className="flex items-center gap-2">
              <Input type="date" aria-label="From date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
              <span className="text-xs text-slate-400">to</span>
              <Input type="date" aria-label="To date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
            </div>
          </>
        }
      >
        <ExamTimetableTable
          rows={rows}
          loading={query.loading || exams.loading}
          error={query.error ?? exams.error}
          onRetry={query.reload}
          subjectName={subjects.name}
          examName={(id) => (exams.data ?? []).find((e) => e.id === id)?.name ?? ''}
        />
      </TableCard>
    </>
  );
}
