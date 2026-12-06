import { useEffect, useMemo, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { academicsApi, type TeacherSubject, type TimetableEntry, type WeekDay } from '@/api/academics';
import type { Classroom } from '@/api/classrooms';
import { errorMessage } from '@/api/errors';
import { Alert, Button, Combobox, FormField, Modal, useToast } from '@/components/ui';
import { teacherClashes } from './gridLayout';

export interface CellTarget {
  day: WeekDay;
  period: number;
  time: { start: string; end: string };
  entry: TimetableEntry | null;
}

/**
 * Set or change the subject-teacher of one period. The backend has no delete for timetable
 * entries, so a period can be changed but not cleared.
 *
 * Checks shown here are the ones that can be decided from backend data:
 * - the same subject-teacher may be used only once per day in a class (model unique_together);
 * - the teacher already teaching another class of the same year in this period (a warning).
 */
export function CellEditor({
  target,
  classroom,
  classrooms,
  classAssignments,
  classEntries,
  subjectName,
  teacherName,
  onClose,
  onSaved,
}: {
  target: CellTarget | null;
  classroom: Classroom;
  classrooms: Classroom[];
  classAssignments: TeacherSubject[];
  classEntries: TimetableEntry[];
  subjectName: (id: number) => string;
  teacherName: (id: number) => string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [teacherEntries, setTeacherEntries] = useState<TimetableEntry[] | null>(null);

  useEffect(() => {
    if (!target) return;
    setValue(target.entry && typeof target.entry.teacher_subject === 'number' ? String(target.entry.teacher_subject) : '');
    setError(null);
  }, [target]);

  const assignment = classAssignments.find((a) => a.id === Number(value)) ?? null;

  useEffect(() => {
    let cancelled = false;
    setTeacherEntries(null);
    if (!assignment) return;
    academicsApi
      .timetableOfTeacher(assignment.teacher)
      .then((rows) => !cancelled && setTeacherEntries(rows))
      .catch(() => !cancelled && setTeacherEntries([]));
    return () => {
      cancelled = true;
    };
  }, [assignment]);

  const options = useMemo(
    () =>
      classAssignments
        .map((a) => ({ value: String(a.id), label: subjectName(a.subject), description: teacherName(a.teacher) || `Teacher #${a.teacher}` }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [classAssignments, subjectName, teacherName],
  );

  const usedSameDay =
    target && assignment
      ? classEntries.find((e) => e.id !== target.entry?.id && e.day === target.day && e.teacher_subject === assignment.id)
      : undefined;
  const clashes =
    target && assignment && teacherEntries
      ? teacherClashes(teacherEntries, target.day, target.period, classroom.id, (id) => classrooms.find((c) => c.id === id)?.academic_year === classroom.academic_year)
      : [];
  const clashText = clashes
    .map((e) => classrooms.find((c) => c.id === e.classroom))
    .map((c) => (c ? `${c.standard} - ${c.division}` : 'another class'))
    .join(', ');

  const save = async () => {
    if (!target || !assignment) return setError('Choose a subject and teacher.');
    if (usedSameDay) return setError(`${subjectName(assignment.subject)} with this teacher is already in period ${usedSameDay.period_detail?.period_number} on ${target.day}.`);
    setBusy(true);
    setError(null);
    try {
      const period_detail = { period_number: target.period, start_time: target.time.start, end_time: target.time.end };
      if (target.entry) await academicsApi.updateTimetableEntry({ id: target.entry.id, teacher_subject: assignment.id, period_detail });
      else await academicsApi.createTimetableEntry({ classroom: classroom.id, teacher_subject: assignment.id, day: target.day, period_detail });
      toast.success('Timetable updated');
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={target !== null}
      onClose={onClose}
      busy={busy}
      size="md"
      title={target ? `${target.day}, period ${target.period}` : ''}
      description={target ? `Class ${classroom.standard} - ${classroom.division} · ${target.time.start}${target.time.end ? `–${target.time.end}` : ''}` : undefined}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button loading={busy} onClick={save} disabled={!assignment || !!usedSameDay}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <Alert tone="danger">{error}</Alert>}
        <FormField label="Subject and teacher" required hint={options.length ? 'From the teacher assignments of this class.' : undefined}>
          <Combobox value={value} onChange={setValue} options={options} placeholder="Choose..." />
        </FormField>
        {options.length === 0 && <Alert tone="warning">No teacher assignments for this class. Add them under Subjects → Teacher assignments.</Alert>}
        {usedSameDay && (
          <Alert tone="danger">
            This subject-teacher is already used on {target?.day} (period {usedSameDay.period_detail?.period_number}). The backend allows it once per day per class.
          </Alert>
        )}
        {clashes.length > 0 && (
          <Alert tone="warning">
            <span className="flex items-start gap-2">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              {assignment ? teacherName(assignment.teacher) : 'The teacher'} already teaches {clashText} in this period. You can still save.
            </span>
          </Alert>
        )}
        {target?.entry && <p className="text-xs text-slate-500">A period can be changed but not emptied: the backend has no delete for timetable entries.</p>}
      </div>
    </Modal>
  );
}
