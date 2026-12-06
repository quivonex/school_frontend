import { useMemo, useState } from 'react';
import { CalendarClock, NotebookText } from 'lucide-react';
import { academicsApi, type Homework } from '@/api/academics';
import { Badge, Card, CardBody, Combobox, EmptyState, ErrorState, PageHeader, PageLoader, Select } from '@/components/ui';
import { SearchInput } from '@/components/data';
import { useAsync } from '@/hooks/useAsync';
import { useMyStudent, useSubjects, subjectColor } from '@/hooks/useAcademics';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';
import { STATUS_LABEL, STATUS_TONE, homeworkStatus, todayIso } from './homeworkRules';

/**
 * Student portal: homework of the student's own class (homework_retrieve_classroom_id, the
 * endpoint students may use), newest due date first.
 */
export function StudentHomework({ schoolId }: { schoolId: number }) {
  const me = useMyStudent();
  const subjects = useSubjects(schoolId);
  const s = me.data;
  const list = useAsync(async () => {
    if (!s?.standard || !s.division) return [] as Homework[];
    const rows = await academicsApi.homeworkOfClass(schoolId, s.standard, s.division);
    // Only the student's own classroom (the endpoint matches standard + division only).
    return s.classroom ? rows.filter((h) => h.classroom === s.classroom) : rows;
  }, [schoolId, s?.standard, s?.division, s?.classroom]);
  const [subject, setSubject] = useState('');
  const [when, setWhen] = useState('upcoming');
  const [search, setSearch] = useState('');
  const today = todayIso();

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (list.data ?? [])
      .filter((h) => (!subject || h.subject === Number(subject)) && (when === 'all' || (when === 'upcoming' ? h.due_date >= today : h.due_date < today)))
      .filter((h) => !q || h.homework_description.toLowerCase().includes(q) || (h.subject_name ?? '').toLowerCase().includes(q))
      .sort((a, b) => (when === 'past' ? b.due_date.localeCompare(a.due_date) : a.due_date.localeCompare(b.due_date)));
  }, [list.data, subject, when, search, today]);

  if (me.loading) return <PageLoader />;
  if (me.error || !s) return <ErrorState message={me.error ?? 'Your student record could not be loaded.'} onRetry={me.reload} />;

  const subjectOptions = Array.from(new Set((list.data ?? []).map((h) => h.subject))).map((id) => ({ value: String(id), label: subjects.name(id) }));

  return (
    <>
      <PageHeader title="My homework" description={`Class ${s.standard} - ${s.division} · ${s.academic_year}`} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput value={search} onChange={setSearch} placeholder="Search homework" className="w-full sm:w-64" />
        <Combobox className="w-full sm:w-44" value={subject} onChange={setSubject} options={subjectOptions} placeholder="All subjects" clearable />
        <Select
          className="sm:w-36"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          options={[
            { value: 'upcoming', label: 'To do' },
            { value: 'past', label: 'Past' },
            { value: 'all', label: 'All' },
          ]}
          aria-label="Show"
        />
      </div>
      {list.loading ? (
        <PageLoader />
      ) : list.error ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState icon={<NotebookText className="h-6 w-6" />} title={when === 'upcoming' ? 'No homework to do' : 'No homework'} description="New homework from your teachers appears here." />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((h) => {
            const st = homeworkStatus(h.due_date, today);
            return (
              <Card key={h.id}>
                <CardBody className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset', subjectColor(h.subject))}>{h.subject_name || subjects.name(h.subject)}</span>
                    <Badge tone={STATUS_TONE[st]}>{STATUS_LABEL[st]}</Badge>
                  </div>
                  <p className="whitespace-pre-line text-sm text-slate-800">{h.homework_description}</p>
                  <p className="flex items-center gap-1.5 text-xs text-slate-500">
                    <CalendarClock className="h-3.5 w-3.5" /> Given {formatDate(h.assigned_date)} · due {formatDate(h.due_date)}
                  </p>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
