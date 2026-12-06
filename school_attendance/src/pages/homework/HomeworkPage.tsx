import { useState } from 'react';
import { Eye, Pencil, Plus } from 'lucide-react';
import { academicsApi, type Homework } from '@/api/academics';
import type { Filters } from '@/api/schools';
import { Badge, Button, Combobox, IconButton, Input, Modal, PageHeader, Select, Switch, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useAssignments, useMyStudent, useMyTeacherId, useSubjects, subjectColor } from '@/hooks/useAcademics';
import { useAcademicYears, useClassrooms, useTeacherNames } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';
import { STATUS_LABEL, STATUS_TONE, dueDateError, homeworkStatus, todayIso } from './homeworkRules';
import { StudentHomework } from './StudentHomework';

export function HomeworkPage() {
  useDocumentTitle('Homework');
  const { isStudent } = useMyStudent();
  return <RequireSchool>{(schoolId) => (isStudent ? <StudentHomework schoolId={schoolId} /> : <HomeworkList schoolId={schoolId} />)}</RequireSchool>;
}

/** Staff and teachers: homework_filter with server filters and pagination. */
function HomeworkList({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const myTeacherId = useMyTeacherId();
  const classrooms = useClassrooms(schoolId);
  const years = useAcademicYears(schoolId);
  const subjects = useSubjects(schoolId);
  const teachers = useTeacherNames(schoolId);
  const assignments = useAssignments(can('school_homework/teacher-subject/all/') ? schoolId : null);
  const [year, setYear] = useState('');
  const [classId, setClassId] = useState('');
  const [subject, setSubject] = useState('');
  const [teacher, setTeacher] = useState('');
  const [mine, setMine] = useState(true);
  const [when, setWhen] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [editing, setEditing] = useState<Homework | 'new' | null>(null);
  const [viewing, setViewing] = useState<Homework | null>(null);
  const activeYear = year || years.current;
  const today = todayIso();

  const filters: Filters = { classroom__school: schoolId };
  if (activeYear) filters.classroom__academic_year = activeYear;
  if (classId) filters.classroom = Number(classId);
  if (subject) filters.subject = Number(subject);
  if (myTeacherId && mine) filters.teacher = myTeacherId;
  else if (teacher) filters.teacher = Number(teacher);
  if (when === 'upcoming') filters.due_date__gte = today;
  if (when === 'overdue') filters.due_date__lt = today;
  if (from) filters.assigned_date__gte = from;
  if (to) filters.assigned_date__lte = to;
  if (search.trim()) filters.homework_description__icontains = search.trim();
  const deps = [schoolId, activeYear, classId, subject, teacher, mine, when, from, to, search, page, pageSize];
  const { data, loading, error, reload } = useAsync(() => academicsApi.filterHomework(filters, { page, page_size: pageSize }), deps);
  const rows = (data?.data ?? []).slice().sort((a, b) => b.assigned_date.localeCompare(a.assigned_date) || b.id - a.id);
  const resetPage = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };
  const className = (id: number) => {
    const c = classrooms.find(id);
    return c ? `${c.standard} - ${c.division}` : `#${id}`;
  };
  const canEdit = (h: Homework) => can('school_homework/homework_update/') && (!myTeacherId || h.teacher === myTeacherId);
  const current = editing && editing !== 'new' ? editing : null;

  return (
    <>
      <PageHeader
        title="Homework"
        description="Homework given to each class. Students see the homework of their class in their portal."
        actions={
          can('school_homework/homework_create/') && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
              New homework
            </Button>
          )
        }
      />
      <TableCard
        toolbar={
          <>
            <SearchInput value={search} onChange={resetPage(setSearch)} placeholder="Search in the description" className="w-full sm:w-60" />
            <Combobox
              className="w-full sm:w-36"
              value={activeYear}
              onChange={(v) => {
                setYear(v);
                setClassId('');
                setPage(1);
              }}
              options={years.options.length ? years.options : classrooms.yearOptions}
              placeholder="Year"
            />
            <Combobox className="w-[calc(50%-0.25rem)] sm:w-32" value={classId} onChange={resetPage(setClassId)} options={classrooms.classroomOptions(activeYear || undefined)} placeholder="Class" clearable />
            <Combobox className="w-[calc(50%-0.25rem)] sm:w-40" value={subject} onChange={resetPage(setSubject)} options={subjects.options(true)} placeholder="Subject" clearable />
            {myTeacherId ? (
              <Switch label="Only mine" checked={mine} onChange={resetPage(setMine)} />
            ) : (
              <Combobox className="w-full sm:w-44" value={teacher} onChange={resetPage(setTeacher)} options={teachers.options} placeholder="Teacher" clearable />
            )}
            <Select
              className="sm:w-32"
              value={when}
              onChange={(e) => resetPage(setWhen)(e.target.value)}
              options={[
                { value: 'upcoming', label: 'Not yet due' },
                { value: 'overdue', label: 'Past due' },
              ]}
              placeholder="Any due date"
              aria-label="Due"
            />
            <div className="flex items-center gap-2">
              <Input type="date" aria-label="Assigned from" value={from} onChange={(e) => resetPage(setFrom)(e.target.value)} className="w-40" />
              <span className="text-xs text-slate-400">to</span>
              <Input type="date" aria-label="Assigned to" value={to} onChange={(e) => resetPage(setTo)(e.target.value)} className="w-40" />
            </div>
          </>
        }
        footer={
          <Pagination
            meta={data?.pagination ?? null}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            disabled={loading}
          />
        }
      >
        <DataTable
          columns={[
            {
              key: 'due_date',
              header: 'Due',
              sortValue: (h) => h.due_date,
              render: (h) => {
                const st = homeworkStatus(h.due_date, today);
                return (
                  <div>
                    <p className="font-medium text-slate-900">{formatDate(h.due_date)}</p>
                    <Badge tone={STATUS_TONE[st]}>{STATUS_LABEL[st]}</Badge>
                  </div>
                );
              },
            },
            { key: 'classroom', header: 'Class', render: (h) => className(h.classroom) },
            {
              key: 'subject',
              header: 'Subject',
              render: (h) => (
                <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset', subjectColor(h.subject))}>{h.subject_name || subjects.name(h.subject)}</span>
              ),
            },
            { key: 'homework_description', header: 'Homework', render: (h) => <span className="line-clamp-2 text-slate-700">{h.homework_description}</span> },
            { key: 'teacher', header: 'Teacher', hideOnMobile: true, render: (h) => teachers.name(h.teacher) || `#${h.teacher}` },
            { key: 'assigned_date', header: 'Given', hideOnMobile: true, sortValue: (h) => h.assigned_date, render: (h) => formatDate(h.assigned_date) },
          ]}
          rows={rows}
          rowKey={(h) => h.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No homework found"
          onRowClick={setViewing}
          actions={(h) => (
            <>
              <IconButton label="View" icon={<Eye className="h-4 w-4" />} onClick={() => setViewing(h)} />
              {canEdit(h) && <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(h)} />}
            </>
          )}
        />
      </TableCard>

      <Modal open={viewing !== null} onClose={() => setViewing(null)} title={viewing ? viewing.subject_name || subjects.name(viewing.subject) : ''} description={viewing ? `Class ${className(viewing.classroom)}` : undefined}>
        {viewing && (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-slate-500">Given on</dt>
                <dd className="text-slate-800">{formatDate(viewing.assigned_date)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Due on</dt>
                <dd className="text-slate-800">{formatDate(viewing.due_date)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Teacher</dt>
                <dd className="text-slate-800">{teachers.name(viewing.teacher) || `#${viewing.teacher}`}</dd>
              </div>
            </dl>
            <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-800">{viewing.homework_description}</p>
            {canEdit(viewing) && (
              <Button
                variant="outline"
                leftIcon={<Pencil className="h-4 w-4" />}
                onClick={() => {
                  setEditing(viewing);
                  setViewing(null);
                }}
              >
                Edit
              </Button>
            )}
          </div>
        )}
      </Modal>

      <EntityFormModal
        open={editing !== null}
        title={current ? 'Edit homework' : 'New homework'}
        fields={(v, setValue) => {
          const room = classrooms.rows.find((c) => c.academic_year === v.academic_year && c.standard === v.standard && c.division === v.division) ?? null;
          const teacherForSubjects = myTeacherId ?? (v.teacher ? Number(v.teacher) : null);
          // A teacher's own subjects in the class (assignments), unless they are its class teacher.
          const assigned = room && teacherForSubjects ? assignments.ofClass(room.id).filter((a) => a.teacher === teacherForSubjects) : [];
          const limit = room && assigned.length > 0 && room.class_teacher !== teacherForSubjects;
          const subjectOptions = limit
            ? subjects.options().filter((o) => assigned.some((a) => String(a.subject) === o.value) || o.value === v.subject)
            : subjects.options();
          return [
            {
              name: 'academic_year',
              label: 'Academic year',
              type: 'combobox',
              required: true,
              options: years.options.length ? years.options : classrooms.yearOptions,
              onValueChange: () => {
                setValue('standard', '');
                setValue('division', '');
              },
            },
            {
              name: 'standard',
              label: 'Standard',
              type: 'combobox',
              required: true,
              options: classrooms.standardOptions(v.academic_year || undefined),
              onValueChange: () => setValue('division', ''),
            },
            { name: 'division', label: 'Division', type: 'combobox', required: true, options: v.standard ? classrooms.divisionOptions(v.standard, v.academic_year || undefined) : [] },
            {
              name: 'subject',
              label: 'Subject',
              type: 'combobox',
              required: true,
              options: subjectOptions,
              hint: limit ? 'Your subjects in this class.' : undefined,
            },
            ...(myTeacherId
              ? []
              : [{ name: 'teacher', label: 'Teacher', type: 'combobox' as const, required: true, options: teachers.options }]),
            { name: 'assigned_date', label: 'Assigned date', type: 'date', required: true },
            {
              name: 'due_date',
              label: 'Due date',
              type: 'date',
              required: true,
              check: (due: string, all: Record<string, string>) => dueDateError(all.assigned_date, due),
            },
            { name: 'homework_description', label: 'Homework', type: 'textarea', required: true, wide: true, placeholder: 'What should the students do?' },
          ];
        }}
        initialValues={(() => {
          const c = current ? classrooms.find(current.classroom) : classId ? classrooms.find(Number(classId)) : null;
          return {
            academic_year: c?.academic_year ?? activeYear,
            standard: c?.standard ?? '',
            division: c?.division ?? '',
            subject: current ? String(current.subject) : subject,
            teacher: current ? String(current.teacher) : myTeacherId ? String(myTeacherId) : teacher,
            assigned_date: current?.assigned_date ?? today,
            due_date: current?.due_date ?? '',
            homework_description: current?.homework_description ?? '',
          };
        })()}
        onClose={() => setEditing(null)}
        onSubmit={async (v) => {
          const teacherId = myTeacherId ?? Number(v.teacher);
          const common = { subject: Number(v.subject), teacher: teacherId, assigned_date: v.assigned_date, due_date: v.due_date, homework_description: v.homework_description.trim() };
          if (current) {
            const room = classrooms.rows.find((c) => c.academic_year === v.academic_year && c.standard === v.standard && c.division === v.division);
            await academicsApi.updateHomework({ ...common, id: current.id, school: schoolId, ...(room ? { classroom: room.id } : {}) });
            toast.success('Homework updated');
          } else {
            const res = await academicsApi.createHomework({ ...common, school: schoolId, standard: v.standard, division: v.division, academic_year: v.academic_year });
            // homework_create does not store the school; the student endpoint filters by it, so set it.
            if (res.data?.id) await academicsApi.updateHomework({ id: res.data.id, school: schoolId, teacher: teacherId }).catch(() => undefined);
            toast.success('Homework added');
          }
          setEditing(null);
          reload();
        }}
      />
    </>
  );
}

