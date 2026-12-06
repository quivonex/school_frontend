import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Eye, Pencil, Plus } from 'lucide-react';
import { classroomIdOf, examsApi, type Exam } from '@/api/exams';
import { Badge, Button, Combobox, IconButton, PageHeader, Select, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, useClientTable } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useMyStudent } from '@/hooks/useAcademics';
import { useAcademicYears } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/utils/format';
import { todayIso } from '@/pages/homework/homeworkRules';
import { EXAM_STATUS_LABEL, EXAM_STATUS_TONE, endDateError, examStatus } from './examRules';
import { ExamTabs } from './ExamTabs';

export function ExamsPage() {
  useDocumentTitle('Exams');
  return <RequireSchool>{(schoolId) => <Exams schoolId={schoolId} />}</RequireSchool>;
}

/** Active exams of the school by academic year; admins create and edit them. */
function Exams({ schoolId }: { schoolId: number }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = usePermissions();
  const years = useAcademicYears(schoolId);
  const me = useMyStudent();
  const [yearLabel, setYearLabel] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState<Exam | 'new' | null>(null);
  const today = todayIso();
  const activeLabel = yearLabel || years.current;
  const yearId = years.years.find((y) => y.year_range === activeLabel)?.id ?? null;

  const query = useAsync(async () => {
    const [exams, papers] = await Promise.all([examsApi.exams(schoolId), can('marksheet/examsub_retrieveAll/') ? examsApi.examSubjects(schoolId).catch(() => []) : []]);
    return { exams, papers };
  }, [schoolId]);
  const myClassroom = me.data?.classroom ?? null;
  const rows = useMemo(() => {
    const papers = query.data?.papers ?? [];
    return (query.data?.exams ?? [])
      .filter((e) => !yearId || e.year === yearId)
      .filter((e) => !status || examStatus(e, today) === status)
      // A student sees the exams that have papers for their class (or all, if none are set yet).
      .filter((e) => !myClassroom || !papers.some((p) => p.exam === e.id) || papers.some((p) => p.exam === e.id && classroomIdOf(p.classroom) === myClassroom))
      .map((e) => ({ ...e, papers: papers.filter((p) => p.exam === e.id).length }))
      .sort((a, b) => b.start_date.localeCompare(a.start_date));
  }, [query.data, yearId, status, today, myClassroom]);
  const table = useClientTable(rows, (e) => e.name, 25);
  const current = editing && editing !== 'new' ? editing : null;
  // The exam page (papers per class) is for staff; students use the exam timetable tab.
  const canOpen = can('marksheet/marksheet_retrieveAll/');
  const yearName = (id: number | null) => years.years.find((y) => y.id === id)?.year_range ?? '';

  return (
    <>
      <PageHeader
        title="Exams"
        description="Unit tests, term and final exams of each academic year, with their papers and timetable."
        actions={
          can('marksheet/exam_create/') && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')} disabled={!years.years.length}>
              New exam
            </Button>
          )
        }
      />
      <ExamTabs />
      <TableCard
        toolbar={
          <>
            <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search exams" className="w-full sm:w-60" />
            <Combobox className="w-full sm:w-40" value={activeLabel} onChange={setYearLabel} options={years.options} placeholder="Academic year" loading={years.loading} />
            <Select
              className="sm:w-36"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={Object.entries(EXAM_STATUS_LABEL).map(([value, label]) => ({ value, label }))}
              placeholder="Any status"
              aria-label="Status"
            />
          </>
        }
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable
          columns={[
            { key: 'name', header: 'Exam', sortValue: (e) => e.name, render: (e) => <span className="font-medium text-slate-900">{e.name}</span> },
            { key: 'dates', header: 'Dates', sortValue: (e) => e.start_date, render: (e) => `${formatDate(e.start_date)} – ${formatDate(e.end_date)}` },
            { key: 'year', header: 'Year', hideOnMobile: true, render: (e) => yearName(e.year) || '-' },
            ...(can('marksheet/examsub_retrieveAll/') ? [{ key: 'papers', header: 'Papers', align: 'right' as const, hideOnMobile: true, render: (e: (typeof rows)[number]) => e.papers }] : []),
            {
              key: 'status',
              header: 'Status',
              render: (e) => {
                const st = examStatus(e, today);
                return <Badge tone={EXAM_STATUS_TONE[st]}>{EXAM_STATUS_LABEL[st]}</Badge>;
              },
            },
          ]}
          rows={table.pageRows}
          rowKey={(e) => e.id}
          loading={query.loading || years.loading}
          error={query.error}
          onRetry={query.reload}
          emptyTitle="No exams"
          emptyDescription={!years.years.length && !years.loading ? 'Add an academic year under School setup first.' : undefined}
          onRowClick={canOpen ? (e) => navigate(`/exams/${e.id}`) : undefined}
          actions={(e) => (
            <>
              {canOpen && <IconButton label="View" icon={<Eye className="h-4 w-4" />} onClick={() => navigate(`/exams/${e.id}`)} />}
              {can('marksheet/exam_update/') && <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(e)} />}
            </>
          )}
        />
      </TableCard>
      <ExamFormModal
        schoolId={schoolId}
        exam={editing}
        yearOptions={years.years.map((y) => ({ value: String(y.id), label: y.year_range, description: y.is_current ? 'Current' : undefined }))}
        defaultYear={yearId}
        onClose={() => setEditing(null)}
        onSaved={(saved) => {
          setEditing(null);
          query.reload();
          if (!current && saved?.id) navigate(`/exams/${saved.id}`);
          toast.success(current ? 'Exam updated' : 'Exam created');
        }}
      />
    </>
  );
}

/** Create / edit an exam. There is no delete endpoint: unticking "Active" hides the exam. */
export function ExamFormModal({
  schoolId,
  exam,
  yearOptions,
  defaultYear,
  onClose,
  onSaved,
}: {
  schoolId: number;
  exam: Exam | 'new' | null;
  yearOptions: Array<{ value: string; label: string; description?: string }>;
  defaultYear: number | null;
  onClose: () => void;
  onSaved: (exam: Exam | null) => void;
}) {
  const current = exam && exam !== 'new' ? exam : null;
  return (
    <EntityFormModal
      open={exam !== null}
      title={current ? `Edit ${current.name}` : 'New exam'}
      size="md"
      fields={[
        { name: 'name', label: 'Name', required: true, maxLength: 100, placeholder: 'e.g. First term exam', wide: true },
        { name: 'year', label: 'Academic year', type: 'combobox', required: true, options: yearOptions, wide: true },
        { name: 'start_date', label: 'Start date', type: 'date', required: true },
        { name: 'end_date', label: 'End date', type: 'date', required: true, check: (v: string, all: Record<string, string>) => endDateError(all.start_date, v) },
        ...(current ? [{ name: 'is_active', label: 'Active (untick to hide this exam everywhere; there is no delete)', type: 'checkbox' as const, wide: true }] : []),
      ]}
      initialValues={{
        name: current?.name ?? '',
        year: current?.year ? String(current.year) : defaultYear ? String(defaultYear) : '',
        start_date: current?.start_date ?? '',
        end_date: current?.end_date ?? '',
        is_active: 'true',
      }}
      onClose={onClose}
      onSubmit={async (v) => {
        const payload = { school: schoolId, name: v.name.trim(), year: Number(v.year), start_date: v.start_date, end_date: v.end_date };
        const res = current ? await examsApi.updateExam({ ...payload, id: current.id, is_active: v.is_active !== 'false' }) : await examsApi.createExam(payload);
        onSaved(res.data ?? null);
      }}
    />
  );
}
