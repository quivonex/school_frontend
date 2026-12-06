import { useMemo, useState } from 'react';
import { LayoutGrid, List, Pencil, Plus } from 'lucide-react';
import { academicsApi, type TeacherSubject } from '@/api/academics';
import { Badge, Button, Card, CardBody, CardHeader, Combobox, EmptyState, IconButton, PageHeader, Skeleton, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, useClientTable } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAcademicYears, useClassrooms, useTeacherNames } from '@/hooks/useSchoolData';
import { useAssignments, useSubjects, subjectColor } from '@/hooks/useAcademics';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';
import { SubjectTabs } from './SubjectTabs';

export function AssignmentsPage() {
  useDocumentTitle('Teacher assignments');
  return <RequireSchool>{(schoolId) => <Assignments schoolId={schoolId} />}</RequireSchool>;
}

type Row = TeacherSubject & { teacherName: string; subjectName: string; className: string; classSort: string };

/**
 * Teacher-subject assignments (who teaches which subject in which classroom). They feed the class
 * timetable and decide which teachers may enter marks for a subject.
 */
function Assignments({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const assignments = useAssignments(schoolId);
  const classrooms = useClassrooms(schoolId);
  const subjects = useSubjects(schoolId);
  const teachers = useTeacherNames(schoolId);
  const years = useAcademicYears(schoolId);
  const [year, setYear] = useState('');
  const [classId, setClassId] = useState('');
  const [teacher, setTeacher] = useState('');
  const [subject, setSubject] = useState('');
  const [view, setView] = useState<'list' | 'class'>('list');
  const [editing, setEditing] = useState<TeacherSubject | 'new' | null>(null);
  const activeYear = year || years.current;

  const rows: Row[] = useMemo(
    () =>
      assignments.rows.map((a) => {
        const c = classrooms.find(a.classroom);
        return {
          ...a,
          teacherName: teachers.name(a.teacher) || `Teacher #${a.teacher}`,
          subjectName: subjects.name(a.subject),
          className: c ? `${c.standard} - ${c.division}` : `Class #${a.classroom}`,
          classSort: c ? `${c.standard.padStart(4, '0')}-${c.division}` : '',
        };
      })
      .sort((a, b) => a.classSort.localeCompare(b.classSort, 'en', { numeric: true }) || a.subjectName.localeCompare(b.subjectName)),
    [assignments.rows, classrooms, teachers, subjects],
  );
  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!activeYear || r.academic_year === activeYear || classrooms.find(r.classroom)?.academic_year === activeYear) &&
          (!classId || r.classroom === Number(classId)) &&
          (!teacher || r.teacher === Number(teacher)) &&
          (!subject || r.subject === Number(subject)),
      ),
    [rows, activeYear, classId, teacher, subject, classrooms],
  );
  const table = useClientTable<Row>(filtered, (r) => `${r.teacherName} ${r.subjectName} ${r.className}`, 25);
  const byClass = useMemo(() => {
    const groups = new Map<number, Row[]>();
    for (const r of table.filtered) groups.set(r.classroom, [...(groups.get(r.classroom) ?? []), r]);
    return Array.from(groups.values()).sort((a, b) => a[0].classSort.localeCompare(b[0].classSort, 'en', { numeric: true }));
  }, [table.filtered]);
  const current = editing && editing !== 'new' ? editing : null;
  const loading = assignments.loading || classrooms.loading;

  return (
    <>
      <PageHeader
        title="Teacher assignments"
        description="Which teacher teaches which subject in which class. Used by the class timetable and to decide who may enter marks."
        actions={
          can('school_homework/teacher-subject/create/') && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
              Assign subject
            </Button>
          )
        }
      />
      <SubjectTabs />
      <TableCard
        toolbar={
          <>
            <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search teacher, subject or class" className="w-full sm:w-64" />
            <Combobox
              className="w-full sm:w-36"
              value={activeYear}
              onChange={(v) => {
                setYear(v);
                setClassId('');
              }}
              options={years.options.length ? years.options : classrooms.yearOptions}
              placeholder="Year"
            />
            <Combobox className="w-[calc(50%-0.25rem)] sm:w-32" value={classId} onChange={setClassId} options={classrooms.classroomOptions(activeYear || undefined)} placeholder="Class" clearable />
            <Combobox className="w-[calc(50%-0.25rem)] sm:w-44" value={teacher} onChange={setTeacher} options={teachers.options} placeholder="Teacher" clearable />
            <Combobox className="w-full sm:w-40" value={subject} onChange={setSubject} options={subjects.options(true)} placeholder="Subject" clearable />
            <div className="ml-auto flex rounded-lg border border-slate-200 p-0.5" role="group" aria-label="View">
              {(
                [
                  ['list', 'List', List],
                  ['class', 'By class', LayoutGrid],
                ] as const
              ).map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={view === key}
                  onClick={() => setView(key)}
                  className={cn('flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium', view === key ? 'bg-primary-50 text-primary-700' : 'text-slate-500 hover:text-slate-800')}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </>
        }
        footer={view === 'list' ? <Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} /> : undefined}
      >
        {view === 'list' ? (
          <DataTable
            columns={[
              { key: 'className', header: 'Class', sortValue: (r) => r.classSort, render: (r) => <span className="font-medium text-slate-900">{r.className}</span> },
              {
                key: 'subjectName',
                header: 'Subject',
                sortValue: (r) => r.subjectName,
                render: (r) => <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset', subjectColor(r.subject))}>{r.subjectName}</span>,
              },
              { key: 'teacherName', header: 'Teacher', sortValue: (r) => r.teacherName },
              { key: 'academic_year', header: 'Year', hideOnMobile: true },
            ]}
            rows={table.pageRows}
            rowKey={(r) => r.id}
            loading={loading}
            error={assignments.error}
            onRetry={assignments.reload}
            emptyTitle="No assignments"
            actions={(r) =>
              can('school_homework/teacher-subject/update/') && <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(r)} />
            }
          />
        ) : loading ? (
          <div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-40" />
            ))}
          </div>
        ) : byClass.length === 0 ? (
          <EmptyState title="No assignments" />
        ) : (
          <div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
            {byClass.map((group) => {
              const c = classrooms.find(group[0].classroom);
              return (
                <Card key={group[0].classroom}>
                  <CardHeader
                    title={`Class ${group[0].className}`}
                    description={c?.class_teacher_name ? `Class teacher: ${c.class_teacher_name}` : undefined}
                    actions={<Badge>{group.length} subjects</Badge>}
                  />
                  <CardBody className="space-y-2">
                    {group
                      .slice()
                      .sort((a, b) => a.subjectName.localeCompare(b.subjectName))
                      .map((r) => (
                        <div key={r.id} className="flex items-center justify-between gap-2 text-sm">
                          <span className={cn('truncate rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset', subjectColor(r.subject))}>{r.subjectName}</span>
                          <span className="truncate text-slate-600">{r.teacherName}</span>
                        </div>
                      ))}
                  </CardBody>
                </Card>
              );
            })}
          </div>
        )}
      </TableCard>

      <EntityFormModal
        open={editing !== null}
        title={current ? 'Edit assignment' : 'Assign a subject'}
        size="md"
        fields={(v, setValue) => [
          {
            name: 'year',
            label: 'Academic year',
            type: 'combobox',
            options: years.options.length ? years.options : classrooms.yearOptions,
            onValueChange: () => setValue('classroom', ''),
          },
          { name: 'classroom', label: 'Class', type: 'combobox', required: true, options: classrooms.classroomOptions(v.year || undefined) },
          { name: 'subject', label: 'Subject', type: 'combobox', required: true, options: subjects.options() },
          {
            name: 'teacher',
            label: 'Teacher',
            type: 'combobox',
            required: true,
            options: teachers.options,
            check: (teacherId: string, all: Record<string, string>) =>
              assignments.rows.some(
                (a) => a.id !== current?.id && a.classroom === Number(all.classroom) && a.subject === Number(all.subject) && a.teacher === Number(teacherId),
              )
                ? 'This teacher already teaches this subject in this class.'
                : null,
          },
          ...(current ? [{ name: 'is_active', label: 'Active (untick to remove from lists and timetables)', type: 'checkbox' as const, wide: true }] : []),
        ]}
        initialValues={{
          year: current ? (classrooms.find(current.classroom)?.academic_year ?? activeYear) : activeYear,
          classroom: current ? String(current.classroom) : classId,
          subject: current ? String(current.subject) : subject,
          teacher: current ? String(current.teacher) : teacher,
          is_active: 'true',
        }}
        onClose={() => setEditing(null)}
        onSubmit={async (v) => {
          const payload = { school: schoolId, teacher: Number(v.teacher), subject: Number(v.subject), classroom: Number(v.classroom) };
          if (current) await academicsApi.updateAssignment({ ...payload, id: current.id, is_active: v.is_active !== 'false' });
          else await academicsApi.createAssignment(payload);
          toast.success(current ? 'Assignment updated' : 'Subject assigned');
          setEditing(null);
          assignments.reload();
        }}
      />
    </>
  );
}
