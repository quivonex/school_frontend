import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { CalendarPlus, ChevronDown, Plus, Save, Trash2, Wand2 } from 'lucide-react';
import { academicsApi } from '@/api/academics';
import { dailyLogApi, type DailyLog } from '@/api/dailyLog';
import { errorMessage } from '@/api/errors';
import { Alert, Button, Card, CardBody, CardHeader, Checkbox, Combobox, ErrorState, FormField, IconButton, Input, PageHeader, PageLoader, Textarea, useToast } from '@/components/ui';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useAssignments, useMyTeacherId, useSubjects } from '@/hooks/useAcademics';
import { useAcademicYears, useClassrooms, useTeacherNames } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';
import { todayIso } from '@/pages/homework/homeworkRules';
import { emptyLecture, lectureErrors, toDraft, toLecture, type LectureDraft } from './lectureRules';

export function DailyLogFormPage() {
  return <RequireSchool>{(schoolId) => <Loader schoolId={schoolId} />}</RequireSchool>;
}

function Loader({ schoolId }: { schoolId: number }) {
  const { id } = useParams();
  const query = useAsync(async () => (id ? dailyLogApi.get(Number(id)) : null), [id]);
  useDocumentTitle(id ? 'Edit daily log' : 'New daily log');
  if (query.loading) return <PageLoader />;
  if (query.error) return <ErrorState message={query.error} onRetry={query.reload} />;
  if (query.data && query.data.school !== schoolId) return <ErrorState message="This entry belongs to another school." />;
  return <DailyLogForm key={query.data?.id ?? 'new'} schoolId={schoolId} log={query.data ?? null} />;
}

const DETAIL_FIELDS = [
  ['chapter', 'Chapter / topic'],
  ['learning_outcomes', 'Learning outcomes'],
  ['teaching_methods', 'Teaching methods'],
  ['teaching_aids', 'Teaching aids'],
  ['teacher_activity', 'Teacher activity'],
  ['student_activity', 'Student activity'],
  ['assessment', 'Assessment'],
] as const;

const WEEKDAY = (iso: string) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long' }) : '');

/** One day of a teacher: special note and the lectures taken, with details per lecture. */
function DailyLogForm({ schoolId, log }: { schoolId: number; log: DailyLog | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const myTeacherId = useMyTeacherId();
  const teachers = useTeacherNames(schoolId);
  const subjects = useSubjects(schoolId);
  const classrooms = useClassrooms(schoolId);
  const years = useAcademicYears(schoolId);
  const assignments = useAssignments(schoolId);
  const [date, setDate] = useState(log?.date ?? todayIso());
  const [teacher, setTeacher] = useState(log ? String(log.teacher) : myTeacherId ? String(myTeacherId) : '');
  const [special, setSpecial] = useState(log?.today_spl ?? '');
  const [lectures, setLectures] = useState<LectureDraft[]>(() =>
    log ? log.lec_descriptions.slice().sort((a, b) => a.lec_no - b.lec_no).map(toDraft) : [emptyLecture('1')],
  );
  const [open, setOpen] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const [filling, setFilling] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const teacherId = Number(teacher) || null;

  // A teacher has one record per date: on a new entry, point to the existing one.
  const existing = useAsync(async () => (!log && teacherId && date ? dailyLogApi.byDate(teacherId, date) : null), [log?.id, teacherId, date]);
  const errors = useMemo(() => lectureErrors(lectures), [lectures]);
  const classOptions = useMemo(
    () => classrooms.rows.filter((c) => !years.current || c.academic_year === years.current).map((c) => `${c.standard} - ${c.division}`).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })),
    [classrooms.rows, years.current],
  );

  useEffect(() => {
    if (lectures.length && !open) setOpen(lectures[0].key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (key: string, patch: Partial<LectureDraft>) => setLectures((cur) => cur.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  /** Lectures from the teacher's class timetable for the weekday of the date (current year). */
  const fillFromTimetable = async () => {
    if (!teacherId) return;
    setFilling(true);
    try {
      const day = WEEKDAY(date);
      const rows = (await academicsApi.timetableOfTeacher(teacherId))
        .filter((e) => e.day === day && e.period_detail?.period_number)
        .filter((e) => !years.current || classrooms.find(e.classroom)?.academic_year === years.current)
        .sort((a, b) => (a.period_detail?.period_number ?? 0) - (b.period_detail?.period_number ?? 0));
      if (rows.length === 0) {
        toast.info('No lessons in the timetable', `Nothing on ${day} for this teacher.`);
        return;
      }
      const drafts = rows.map((e) => {
        const a = typeof e.teacher_subject === 'number' ? assignments.find(e.teacher_subject) : null;
        const c = classrooms.find(e.classroom);
        return { ...emptyLecture(String(e.period_detail?.period_number ?? '')), class_name: c ? `${c.standard} - ${c.division}` : '', subject: a ? String(a.subject) : '' };
      });
      setLectures((cur) => {
        const keepIds = cur.filter((l) => l.id);
        return [...keepIds, ...drafts.filter((d) => !keepIds.some((k) => k.lec_no === d.lec_no))];
      });
      setOpen(drafts[0]?.key ?? null);
    } catch (err) {
      toast.error('Could not read the timetable', errorMessage(err));
    } finally {
      setFilling(false);
    }
  };

  const save = async () => {
    setShowErrors(true);
    if (!date || !teacherId) return setFormError('Choose the date and teacher.');
    if (Object.keys(errors).length) {
      setOpen(Object.keys(errors)[0]);
      return setFormError('Fix the highlighted lectures.');
    }
    if (!log && existing.data) return setFormError('There is already an entry for this date. Open it to make changes.');
    setBusy(true);
    setFormError(null);
    try {
      await dailyLogApi.save({
        ...(log ? { id: log.id } : {}),
        school: schoolId,
        date,
        teacher: teacherId,
        today_spl: special.trim(),
        lec_descriptions: lectures.map((l) => toLecture(l, schoolId)),
      });
      toast.success(log ? 'Daily log updated' : 'Daily log saved');
      navigate('/daily-log', { replace: true });
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (subjects.loading || teachers.loading) return <PageLoader />;

  return (
    <>
      <PageHeader title={log ? 'Edit daily log' : 'New daily log'} description={date ? `${WEEKDAY(date)}, ${date}` : undefined} />
      <div className="space-y-5 pb-20">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Card>
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <FormField label="Date" required>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} disabled={!!log} />
            </FormField>
            <FormField label="Teacher" required>
              {myTeacherId ? (
                <Input value={teachers.name(myTeacherId) || 'Me'} disabled />
              ) : (
                <Combobox value={teacher} onChange={setTeacher} options={teachers.options} disabled={!!log} />
              )}
            </FormField>
            {!log && existing.data && (
              <div className="sm:col-span-2">
                <Alert tone="warning">
                  This teacher already has an entry for this date.{' '}
                  <Link to={`/daily-log/${existing.data.id}/edit`} className="font-medium underline">
                    Open it
                  </Link>
                </Alert>
              </div>
            )}
            <FormField label="Special today" className="sm:col-span-2" hint="Events, duties or anything special about the day.">
              <Textarea value={special} onChange={(e) => setSpecial(e.target.value)} rows={2} />
            </FormField>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Lectures"
            description="One row per lecture. Open a lecture to add the chapter, methods and assessment."
            actions={
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" leftIcon={<Wand2 className="h-4 w-4" />} loading={filling} disabled={!teacherId || !date} onClick={fillFromTimetable}>
                  From timetable
                </Button>
                <Button
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => {
                    const next = emptyLecture(String(Math.max(0, ...lectures.map((l) => Number(l.lec_no) || 0)) + 1));
                    setLectures((cur) => [...cur, next]);
                    setOpen(next.key);
                  }}
                >
                  Add lecture
                </Button>
              </div>
            }
          />
          <CardBody className="space-y-3">
            {lectures.length === 0 && <p className="text-sm text-slate-500">No lectures. Add one, or fill them from the timetable.</p>}
            {lectures.map((l) => {
              const err = showErrors ? errors[l.key] : undefined;
              const expanded = open === l.key;
              return (
                <div key={l.key} className={cn('rounded-lg border', err ? 'border-red-300' : 'border-slate-200')}>
                  <div className="grid items-start gap-3 p-3 sm:grid-cols-[6rem_1fr_1fr_auto]">
                    <FormField label="Lecture no." required error={err?.lec_no}>
                      <Input value={l.lec_no} onChange={(e) => update(l.key, { lec_no: e.target.value.replace(/\D/g, '') })} inputMode="numeric" invalid={!!err?.lec_no} />
                    </FormField>
                    <FormField label="Class">
                      <Input value={l.class_name} onChange={(e) => update(l.key, { class_name: e.target.value })} list="daily-log-classes" placeholder="e.g. 5 - A" />
                    </FormField>
                    <FormField label="Subject" required error={err?.subject}>
                      <Combobox value={l.subject} onChange={(v) => update(l.key, { subject: v })} options={subjects.options()} invalid={!!err?.subject} />
                    </FormField>
                    <div className="flex items-end gap-1 pt-6">
                      <IconButton label={expanded ? 'Hide details' : 'Show details'} icon={<ChevronDown className={cn('h-4 w-4 transition', expanded && 'rotate-180')} />} onClick={() => setOpen(expanded ? null : l.key)} />
                      <IconButton label="Remove lecture" tone="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setLectures((cur) => cur.filter((x) => x.key !== l.key))} />
                    </div>
                  </div>
                  {expanded && (
                    <div className="grid gap-4 border-t border-slate-100 p-3 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <Checkbox label="Lecture not taken (off)" checked={l.is_off} onChange={(e) => update(l.key, { is_off: e.target.checked })} />
                      </div>
                      {l.is_off ? (
                        <FormField label="Reason" className="sm:col-span-2">
                          <Textarea value={l.reason} onChange={(e) => update(l.key, { reason: e.target.value })} rows={2} />
                        </FormField>
                      ) : (
                        DETAIL_FIELDS.map(([name, label]) => (
                          <FormField key={name} label={label} className={name === 'chapter' ? 'sm:col-span-2' : undefined}>
                            {name === 'chapter' ? (
                              <Input value={l[name]} onChange={(e) => update(l.key, { [name]: e.target.value })} maxLength={255} />
                            ) : (
                              <Textarea value={l[name]} onChange={(e) => update(l.key, { [name]: e.target.value })} rows={2} />
                            )}
                          </FormField>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <datalist id="daily-log-classes">
              {classOptions.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </CardBody>
        </Card>
      </div>
      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <Button variant="outline" onClick={() => navigate(-1)} disabled={busy}>
          Cancel
        </Button>
        <Button leftIcon={log ? <Save className="h-4 w-4" /> : <CalendarPlus className="h-4 w-4" />} loading={busy} onClick={save}>
          {log ? 'Save changes' : 'Save entry'}
        </Button>
      </div>
    </>
  );
}
