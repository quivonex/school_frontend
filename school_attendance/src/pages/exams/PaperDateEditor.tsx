import { examsApi, classroomIdOf, type Exam, type ExamSubject, type ExamTimetableRow } from '@/api/exams';
import type { Classroom } from '@/api/classrooms';
import { useToast } from '@/components/ui';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { hhmm } from '@/pages/timetable/gridLayout';
import { dateOutsideExam, dateTaken, endTimeError } from './examRules';

interface Props {
  schoolId: number;
  exam: Exam;
  row: ExamTimetableRow | 'new' | null;
  papers: ExamSubject[];
  classrooms: Classroom[];
  /** Every timetable row we can see, for the unique-date check. */
  allRows: ExamTimetableRow[];
  subjectName: (id: number) => string;
  onClose: () => void;
  onSaved: () => void;
}

/** Add or change one paper in the exam timetable (date, time, subject, marks). */
export function PaperDateEditor({ schoolId, exam, row, papers, classrooms, allRows, subjectName, onClose, onSaved }: Props) {
  const toast = useToast();
  const current = row && row !== 'new' ? row : null;
  const standardOf = (p: ExamSubject) => classrooms.find((c) => c.id === classroomIdOf(p.classroom))?.standard ?? '';
  const divisionOf = (p: ExamSubject) => classrooms.find((c) => c.id === classroomIdOf(p.classroom))?.division ?? '';
  const standards = Array.from(new Set(papers.map(standardOf).filter(Boolean)))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map((s) => ({ value: s, label: s }));
  const currentPaper = current?.exam_subject ? papers.find((p) => p.id === current.exam_subject) : undefined;

  return (
    <EntityFormModal
      open={row !== null}
      title={current ? 'Edit exam timetable entry' : 'Add to exam timetable'}
      description={`${exam.name} · ${exam.start_date} to ${exam.end_date}`}
      fields={(v, setValue) => {
        const paper = papers.find((p) => p.id === Number(v.exam_subject));
        return [
          {
            name: 'standard',
            label: 'Standard',
            type: 'combobox',
            required: true,
            options: standards,
            onValueChange: () => {
              setValue('exam_subject', '');
              setValue('subject', '');
            },
          },
          {
            name: 'exam_subject',
            label: 'Paper',
            type: 'combobox',
            required: true,
            options: papers
              .filter((p) => standardOf(p) === v.standard)
              .map((p) => ({ value: String(p.id), label: `${p.name} (${p.total_marks} marks)`, description: `Div ${divisionOf(p)} · ${p.subjects.map(subjectName).join(', ')}` })),
            onValueChange: (id) => {
              const p = papers.find((x) => x.id === Number(id));
              setValue('subject', p && p.subjects.length === 1 ? String(p.subjects[0]) : '');
              if (p) setValue('total_marks', String(p.total_marks));
            },
          },
          {
            name: 'subject',
            label: 'Subject',
            type: 'combobox',
            required: true,
            options: (paper?.subjects ?? []).map((id) => ({ value: String(id), label: subjectName(id) })),
          },
          {
            name: 'exam_date',
            label: 'Date',
            type: 'date',
            required: true,
            hint: dateOutsideExam(v.exam_date, exam) ?? 'Only one paper per date (backend rule).',
            check: (date: string) => {
              const taken = dateTaken(allRows, date, current?.id);
              return taken ? `Another paper is already on this date (${subjectName(taken.subject ?? 0)}, standard ${taken.standard}).` : null;
            },
          },
          { name: 'total_marks', label: 'Total marks', required: true, inputMode: 'numeric', check: (t: string) => (/^\d+$/.test(t) && Number(t) > 0 ? null : 'Enter a whole number above 0.') },
          { name: 'start_time', label: 'Start time', type: 'time', required: true },
          { name: 'end_time', label: 'End time', type: 'time', required: true, check: (t: string, all: Record<string, string>) => endTimeError(all.start_time, t) },
        ];
      }}
      initialValues={{
        standard: current?.standard ?? (currentPaper ? standardOf(currentPaper) : ''),
        exam_subject: current?.exam_subject ? String(current.exam_subject) : '',
        subject: current?.subject ? String(current.subject) : '',
        exam_date: current?.exam_date ?? '',
        total_marks: current ? String(current.total_marks) : '',
        start_time: hhmm(current?.start_time),
        end_time: hhmm(current?.end_time),
      }}
      onClose={onClose}
      onSubmit={async (v) => {
        const payload = {
          school: schoolId,
          exam: exam.id,
          exam_subject: Number(v.exam_subject),
          subject: Number(v.subject),
          standard: v.standard,
          exam_date: v.exam_date,
          start_time: v.start_time,
          end_time: v.end_time,
          total_marks: Number(v.total_marks),
        };
        if (current) await examsApi.updateTimetable({ ...payload, id: current.id });
        else await examsApi.createTimetable(payload);
        toast.success(current ? 'Timetable entry updated' : 'Added to the exam timetable');
        onSaved();
      }}
    />
  );
}
