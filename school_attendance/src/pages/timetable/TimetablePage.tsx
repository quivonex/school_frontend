import { useMemo, useState } from 'react';
import { CalendarRange, Printer, School, UserRound } from 'lucide-react';
import { academicsApi, type TimetableEntry, type WeekDay } from '@/api/academics';
import { Alert, Button, Card, CardBody, CardHeader, Combobox, EmptyState, ErrorState, PageHeader, PageLoader } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useAssignments, useMyStudent, useMyTeacherId, useSubjects, subjectColor } from '@/hooks/useAcademics';
import { useAcademicYears, useClassrooms, useTeacherNames } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';
import { LessonCell, TimetableGrid } from './TimetableGrid';
import { CellEditor, type CellTarget } from './CellEditor';
import { addMissingPeriods, buildDays, buildSlots, cellKey, indexEntries, type Slot } from './gridLayout';
import { useSchoolTimes } from './useSchoolTimes';

export function TimetablePage() {
  useDocumentTitle('Timetable');
  const { isStudent } = useMyStudent();
  return <RequireSchool>{(schoolId) => (isStudent ? <StudentTimetable schoolId={schoolId} /> : <StaffTimetable schoolId={schoolId} />)}</RequireSchool>;
}

function useGrid(schoolId: number, entries: TimetableEntry[]) {
  const times = useSchoolTimes(schoolId);
  return useMemo(() => {
    const t = times.data ?? { periods: [], timeMasters: [], breaks: [] };
    const slots: Slot[] = addMissingPeriods(buildSlots(t.periods, t.timeMasters, t.breaks), entries);
    return { loading: times.loading, timeMasters: t.timeMasters, slots, days: buildDays(t.timeMasters, entries), hasSettings: t.periods.length > 0 || t.timeMasters.length > 0 };
  }, [times.data, times.loading, entries]);
}

function NoPeriods() {
  return (
    <EmptyState
      icon={<CalendarRange className="h-6 w-6" />}
      title="No periods set up"
      description="Add the school's periods and break times under School setup → Periods / Break times / Time master."
    />
  );
}

/** Staff: class timetable (admins can fill it in) or a teacher's timetable. */
function StaffTimetable({ schoolId }: { schoolId: number }) {
  const myTeacherId = useMyTeacherId();
  const [mode, setMode] = useState<'class' | 'teacher'>(myTeacherId ? 'teacher' : 'class');
  return (
    <>
      <PageHeader
        title="Timetable"
        description="Weekly timetable built from the school's periods, break times and teacher assignments."
        actions={
          <Button variant="outline" leftIcon={<Printer className="h-4 w-4" />} onClick={() => window.print()} className="print:hidden">
            Print
          </Button>
        }
      />
      <div className="mb-4 inline-flex rounded-lg border border-slate-200 bg-white p-0.5 print:hidden" role="group" aria-label="Timetable view">
        {(
          [
            ['class', 'Class timetable', School],
            ['teacher', myTeacherId ? 'My timetable' : 'Teacher timetable', UserRound],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            aria-pressed={mode === key}
            onClick={() => setMode(key)}
            className={cn('flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium', mode === key ? 'bg-primary-50 text-primary-700' : 'text-slate-500 hover:text-slate-800')}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>
      {mode === 'class' ? <ClassTimetable schoolId={schoolId} /> : <TeacherTimetable schoolId={schoolId} fixedTeacher={myTeacherId} />}
    </>
  );
}

function ClassTimetable({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const canEdit = can('school_homework/timetable/create/');
  const classrooms = useClassrooms(schoolId);
  const years = useAcademicYears(schoolId);
  const subjects = useSubjects(schoolId);
  const teachers = useTeacherNames(schoolId);
  const assignments = useAssignments(schoolId);
  const [year, setYear] = useState('');
  const [classId, setClassId] = useState('');
  const [target, setTarget] = useState<CellTarget | null>(null);
  const activeYear = year || years.current;
  const room = classrooms.find(Number(classId) || null);
  const entriesQuery = useAsync(
    async () => (room ? (await academicsApi.timetableOfClass(room.standard, room.division, schoolId, room.academic_year)).filter((e) => e.classroom === room.id) : []),
    [room?.id],
  );
  const entries = useMemo(() => entriesQuery.data ?? [], [entriesQuery.data]);
  const grid = useGrid(schoolId, entries);
  const cells = useMemo(() => indexEntries(entries), [entries]);
  const classAssignments = room ? assignments.ofClass(room.id) : [];

  return (
    <Card>
      <CardHeader
        title={room ? `Class ${room.standard} - ${room.division}` : 'Class timetable'}
        description={room ? `${room.academic_year}${room.class_teacher_name ? ` · Class teacher: ${room.class_teacher_name}` : ''}` : 'Choose a class.'}
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Combobox
              className="w-36"
              value={activeYear}
              onChange={(v) => {
                setYear(v);
                setClassId('');
              }}
              options={years.options.length ? years.options : classrooms.yearOptions}
              placeholder="Year"
            />
            <Combobox className="w-36" value={classId} onChange={setClassId} options={classrooms.classroomOptions(activeYear || undefined)} placeholder="Class" loading={classrooms.loading} />
          </div>
        }
      />
      <CardBody className="space-y-3">
        {!room ? (
          <EmptyState icon={<School className="h-6 w-6" />} title="Choose a class" description="Pick the academic year and class to see its weekly timetable." />
        ) : entriesQuery.loading || grid.loading ? (
          <PageLoader />
        ) : entriesQuery.error ? (
          <ErrorState message={entriesQuery.error} onRetry={entriesQuery.reload} />
        ) : !grid.hasSettings && entries.length === 0 ? (
          <NoPeriods />
        ) : (
          <>
            {canEdit && classAssignments.length === 0 && (
              <Alert tone="warning" className="print:hidden">
                This class has no teacher assignments yet. Add them under Subjects → Teacher assignments, then fill in the timetable.
              </Alert>
            )}
            {canEdit && <p className="text-xs text-slate-500 print:hidden">Click a period to set or change its subject and teacher.</p>}
            <TimetableGrid
              days={grid.days}
              slots={grid.slots}
              timeMasters={grid.timeMasters}
              renderCell={(day, slot, time) => {
                const entry = cells.get(cellKey(day, slot.number))?.[0] ?? null;
                const a = entry && typeof entry.teacher_subject === 'number' ? assignments.find(entry.teacher_subject) : null;
                const open = canEdit ? () => setTarget({ day, period: slot.number, time, entry }) : undefined;
                if (!entry) return <LessonCell empty emptyLabel={canEdit ? '+ Add' : undefined} onClick={open} />;
                return (
                  <LessonCell
                    title={a ? subjects.name(a.subject) : 'Removed assignment'}
                    subtitle={a ? teachers.name(a.teacher) : undefined}
                    color={subjectColor(a?.subject ?? null)}
                    time={time}
                    showTime={time.start !== slot.start}
                    onClick={open}
                  />
                );
              }}
            />
          </>
        )}
      </CardBody>
      {room && (
        <CellEditor
          target={target}
          classroom={room}
          classrooms={classrooms.rows}
          classAssignments={classAssignments}
          classEntries={entries}
          subjectName={subjects.name}
          teacherName={teachers.name}
          onClose={() => setTarget(null)}
          onSaved={() => {
            setTarget(null);
            entriesQuery.reload();
          }}
        />
      )}
    </Card>
  );
}

/** A teacher's week across all their classes; two lessons in one period are marked as a clash. */
function TeacherTimetable({ schoolId, fixedTeacher }: { schoolId: number; fixedTeacher: number | null }) {
  const classrooms = useClassrooms(schoolId);
  const years = useAcademicYears(schoolId);
  const subjects = useSubjects(schoolId);
  const teachers = useTeacherNames(schoolId);
  const assignments = useAssignments(schoolId);
  const [teacher, setTeacher] = useState(fixedTeacher ? String(fixedTeacher) : '');
  const [year, setYear] = useState('');
  const activeYear = year || years.current;
  const teacherId = Number(teacher) || null;
  const query = useAsync(async () => (teacherId ? academicsApi.timetableOfTeacher(teacherId) : []), [teacherId]);
  const entries = useMemo(
    () => (query.data ?? []).filter((e) => !activeYear || classrooms.find(e.classroom)?.academic_year === activeYear),
    [query.data, activeYear, classrooms],
  );
  const grid = useGrid(schoolId, entries);
  const cells = useMemo(() => indexEntries(entries), [entries]);
  const lessons = entries.length;

  return (
    <Card>
      <CardHeader
        title={teacherId ? teachers.name(teacherId) || 'Teacher' : 'Teacher timetable'}
        description={teacherId ? `${lessons} lesson${lessons === 1 ? '' : 's'} a week${activeYear ? ` · ${activeYear}` : ''}` : 'Choose a teacher.'}
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Combobox className="w-36" value={activeYear} onChange={setYear} options={years.options.length ? years.options : classrooms.yearOptions} placeholder="Year" />
            {!fixedTeacher && <Combobox className="w-48" value={teacher} onChange={setTeacher} options={teachers.options} placeholder="Teacher" loading={teachers.loading} />}
          </div>
        }
      />
      <CardBody>
        {!teacherId ? (
          <EmptyState icon={<UserRound className="h-6 w-6" />} title="Choose a teacher" />
        ) : query.loading || grid.loading ? (
          <PageLoader />
        ) : query.error ? (
          <ErrorState message={query.error} onRetry={query.reload} />
        ) : !grid.hasSettings && entries.length === 0 ? (
          <NoPeriods />
        ) : (
          <TimetableGrid
            days={grid.days}
            slots={grid.slots}
            timeMasters={grid.timeMasters}
            renderCell={(day: WeekDay, slot, time) => {
              const list = cells.get(cellKey(day, slot.number)) ?? [];
              if (list.length === 0) return <LessonCell empty />;
              const first = list[0];
              const a = typeof first.teacher_subject === 'number' ? assignments.find(first.teacher_subject) : null;
              const c = classrooms.find(first.classroom);
              const others = list
                .slice(1)
                .map((e) => classrooms.find(e.classroom))
                .map((r) => (r ? `${r.standard} - ${r.division}` : 'another class'));
              return (
                <LessonCell
                  title={a ? subjects.name(a.subject) : 'Lesson'}
                  subtitle={c ? `Class ${c.standard} - ${c.division}` : undefined}
                  color={subjectColor(a?.subject ?? null)}
                  time={time}
                  showTime={time.start !== slot.start}
                  conflict={others.length ? `Also in ${others.join(', ')} at this time` : undefined}
                />
              );
            }}
          />
        )}
      </CardBody>
    </Card>
  );
}

/** Student portal: own class timetable (timetable/list/App/, which gives the subject name only). */
function StudentTimetable({ schoolId }: { schoolId: number }) {
  const me = useMyStudent();
  const subjects = useSubjects(schoolId);
  const s = me.data;
  const query = useAsync(async () => {
    if (!s?.standard || !s.division) return [] as TimetableEntry[];
    const rows = await academicsApi.timetableOfClassForApp(s.standard, s.division, schoolId, s.academic_year);
    return s.classroom ? rows.filter((e) => e.classroom === s.classroom) : rows;
  }, [s?.standard, s?.division, s?.classroom]);
  const entries = useMemo(() => query.data ?? [], [query.data]);
  const grid = useGrid(schoolId, entries);
  const cells = useMemo(() => indexEntries(entries), [entries]);

  if (me.loading) return <PageLoader />;
  if (me.error || !s) return <ErrorState message={me.error ?? 'Your student record could not be loaded.'} onRetry={me.reload} />;
  return (
    <>
      <PageHeader
        title="My timetable"
        description={`Class ${s.standard} - ${s.division} · ${s.academic_year}`}
        actions={
          <Button variant="outline" leftIcon={<Printer className="h-4 w-4" />} onClick={() => window.print()} className="print:hidden">
            Print
          </Button>
        }
      />
      <Card>
        <CardBody>
          {query.loading || grid.loading ? (
            <PageLoader />
          ) : query.error ? (
            <ErrorState message={query.error} onRetry={query.reload} />
          ) : !grid.hasSettings && entries.length === 0 ? (
            <NoPeriods />
          ) : (
            <TimetableGrid
              days={grid.days}
              slots={grid.slots}
              timeMasters={grid.timeMasters}
              renderCell={(day, slot, time) => {
                const e = cells.get(cellKey(day, slot.number))?.[0];
                if (!e) return <LessonCell empty />;
                const name = String(e.teacher_subject ?? '').trim() || 'Lesson';
                // Same colour as in the staff views: look the subject up by name.
                const id = subjects.rows.find((x) => x.name.trim() === name)?.id ?? name;
                return <LessonCell title={name} color={subjectColor(id)} time={time} showTime={time.start !== slot.start} />;
              }}
            />
          )}
        </CardBody>
      </Card>
    </>
  );
}
