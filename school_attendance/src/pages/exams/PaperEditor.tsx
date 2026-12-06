import { useEffect, useState } from 'react';
import { examsApi, classroomIdOf, type Exam, type ExamSubject } from '@/api/exams';
import type { Classroom } from '@/api/classrooms';
import { errorMessage, isApiError } from '@/api/errors';
import { Alert, Button, Checkbox, Combobox, FormField, Input, Modal, useToast, type ComboOption } from '@/components/ui';

interface Props {
  schoolId: number;
  exam: Exam;
  paper: ExamSubject | 'new' | null;
  /** Classrooms of the exam's academic year. */
  classrooms: Classroom[];
  subjectOptions: ComboOption[];
  onClose: () => void;
  onSaved: () => void;
}

/**
 * Exam subject ("paper"): one exam, one class (standard + division in the exam's year), one or
 * more subjects, a name (e.g. Theory, Practical, Oral) and the total marks.
 */
export function PaperEditor({ schoolId, exam, paper, classrooms, subjectOptions, onClose, onSaved }: Props) {
  const toast = useToast();
  const current = paper && paper !== 'new' ? paper : null;
  const [standard, setStandard] = useState('');
  const [divisions, setDivisions] = useState<string[]>([]);
  const [subjects, setSubjects] = useState<number[]>([]);
  const [name, setName] = useState('');
  const [examType, setExamType] = useState('');
  const [total, setTotal] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (paper === null) return;
    const room = current ? classrooms.find((c) => c.id === classroomIdOf(current.classroom)) : null;
    setStandard(room?.standard ?? '');
    setDivisions(room ? [room.division] : []);
    setSubjects(current?.subjects ?? []);
    setName(current?.name ?? '');
    setExamType(current?.exam_type ?? '');
    setTotal(current ? String(current.total_marks) : '');
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paper]);

  const standards = Array.from(new Set(classrooms.map((c) => c.standard)))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map((s) => ({ value: s, label: s }));
  const divisionsOf = classrooms
    .filter((c) => c.standard === standard)
    .map((c) => c.division)
    .sort();

  const save = async () => {
    const found: Record<string, string> = {};
    if (!standard) found.standard = 'Choose a standard.';
    if (divisions.length === 0) found.division = 'Choose at least one division.';
    if (subjects.length === 0) found.subjects = 'Choose at least one subject.';
    if (!name.trim()) found.name = 'Name is required.';
    if (!/^\d+$/.test(total.trim()) || Number(total) <= 0) found.total_marks = 'Enter a whole number above 0.';
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const base = { school: schoolId, exam: exam.id, standard, subjects, name: name.trim(), exam_type: examType.trim() || undefined, total_marks: Number(total) };
      if (current) await examsApi.updateExamSubject({ ...base, id: current.id, division: divisions[0] });
      // One paper per division (the backend links one classroom per exam subject).
      else for (const division of divisions) await examsApi.createExamSubject({ ...base, division });
      toast.success(current ? 'Paper updated' : divisions.length > 1 ? `${divisions.length} papers added` : 'Paper added');
      onSaved();
    } catch (err) {
      if (isApiError(err) && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      else setErrors({ _form: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={paper !== null}
      onClose={onClose}
      busy={busy}
      size="lg"
      title={current ? 'Edit paper' : 'Add paper'}
      description={`${exam.name} · the class is looked up in the exam's academic year`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button loading={busy} onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {errors._form && <Alert tone="danger">{errors._form}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Standard" required error={errors.standard}>
            <Combobox
              value={standard}
              onChange={(v) => {
                setStandard(v);
                setDivisions([]);
              }}
              options={standards}
              invalid={!!errors.standard}
            />
          </FormField>
          <FormField label={current ? 'Division' : 'Divisions'} required error={errors.division} hint={current ? undefined : 'Pick several to add the same paper to each.'}>
            <div className="flex min-h-10 flex-wrap items-center gap-3">
              {standard && divisionsOf.length === 0 && <span className="text-sm text-slate-400">No classes</span>}
              {divisionsOf.map((d) => (
                <Checkbox
                  key={d}
                  label={d}
                  checked={divisions.includes(d)}
                  onChange={(e) =>
                    setDivisions((cur) => (current ? (e.target.checked ? [d] : []) : e.target.checked ? [...cur, d] : cur.filter((x) => x !== d)))
                  }
                />
              ))}
            </div>
          </FormField>
          <FormField label="Paper name" required error={errors.name} hint="e.g. Theory, Practical, Oral">
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={255} invalid={!!errors.name} />
          </FormField>
          <FormField label="Type" hint="Optional, e.g. Written">
            <Input value={examType} onChange={(e) => setExamType(e.target.value)} maxLength={255} />
          </FormField>
          <FormField label="Total marks" required error={errors.total_marks}>
            <Input value={total} onChange={(e) => setTotal(e.target.value.replace(/\D/g, ''))} inputMode="numeric" invalid={!!errors.total_marks} />
          </FormField>
        </div>
        <FormField label="Subjects" required error={errors.subjects}>
          <div className="grid max-h-56 gap-2 overflow-y-auto rounded-lg border border-slate-200 p-3 sm:grid-cols-2">
            {subjectOptions.length === 0 && <span className="text-sm text-slate-400">No subjects. Add them under Subjects.</span>}
            {subjectOptions.map((o) => (
              <Checkbox
                key={o.value}
                label={o.label}
                checked={subjects.includes(Number(o.value))}
                onChange={(e) => setSubjects((cur) => (e.target.checked ? [...cur, Number(o.value)] : cur.filter((x) => x !== Number(o.value))))}
              />
            ))}
          </div>
        </FormField>
      </div>
    </Modal>
  );
}
