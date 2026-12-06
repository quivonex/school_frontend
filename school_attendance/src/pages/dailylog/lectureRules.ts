import type { Lecture } from '@/api/dailyLog';

export type LectureDraft = {
  key: string;
  id?: number;
  lec_no: string;
  class_name: string;
  subject: string;
  is_off: boolean;
  reason: string;
  chapter: string;
  learning_outcomes: string;
  teaching_methods: string;
  teaching_aids: string;
  teacher_activity: string;
  student_activity: string;
  assessment: string;
};

let seq = 0;
export const newKey = () => `l${Date.now()}-${(seq += 1)}`;

export const emptyLecture = (lecNo = ''): LectureDraft => ({
  key: newKey(),
  lec_no: lecNo,
  class_name: '',
  subject: '',
  is_off: false,
  reason: '',
  chapter: '',
  learning_outcomes: '',
  teaching_methods: '',
  teaching_aids: '',
  teacher_activity: '',
  student_activity: '',
  assessment: '',
});

export const toDraft = (l: Lecture): LectureDraft => ({
  key: newKey(),
  id: l.id,
  lec_no: String(l.lec_no),
  class_name: l.class_name ?? '',
  subject: String(l.subject),
  is_off: l.is_off,
  reason: l.reason ?? '',
  chapter: l.chapter ?? '',
  learning_outcomes: l.learning_outcomes ?? '',
  teaching_methods: l.teaching_methods ?? '',
  teaching_aids: l.teaching_aids ?? '',
  teacher_activity: l.teacher_activity ?? '',
  student_activity: l.student_activity ?? '',
  assessment: l.assessment ?? '',
});

/** Errors per lecture key and field: lecture number (whole, > 0, not repeated) and subject. */
export function lectureErrors(drafts: LectureDraft[]): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  const seen = new Map<string, number>();
  for (const d of drafts) seen.set(d.lec_no.trim(), (seen.get(d.lec_no.trim()) ?? 0) + 1);
  for (const d of drafts) {
    const e: Record<string, string> = {};
    if (!/^\d+$/.test(d.lec_no.trim()) || Number(d.lec_no) < 1) e.lec_no = 'Enter a lecture number (1, 2, ...).';
    else if ((seen.get(d.lec_no.trim()) ?? 0) > 1) e.lec_no = 'This lecture number is used twice.';
    if (!d.subject) e.subject = 'Choose a subject.';
    if (Object.keys(e).length) out[d.key] = e;
  }
  return out;
}

const orNull = (v: string) => (v.trim() ? v.trim() : null);

export function toLecture(d: LectureDraft, school: number): Lecture {
  return {
    ...(d.id ? { id: d.id } : {}),
    school,
    lec_no: Number(d.lec_no),
    class_name: orNull(d.class_name),
    subject: Number(d.subject),
    is_off: d.is_off,
    reason: d.is_off ? orNull(d.reason) : null,
    chapter: orNull(d.chapter),
    learning_outcomes: orNull(d.learning_outcomes),
    teaching_methods: orNull(d.teaching_methods),
    teaching_aids: orNull(d.teaching_aids),
    teacher_activity: orNull(d.teacher_activity),
    student_activity: orNull(d.student_activity),
    assessment: orNull(d.assessment),
  };
}
