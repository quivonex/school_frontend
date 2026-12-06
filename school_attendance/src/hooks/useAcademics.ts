import { useMemo } from 'react';
import { academicsApi, type Subject, type TeacherSubject } from '@/api/academics';
import { studentsApi, type Student } from '@/api/students';
import { useAuth } from '@/auth/useAuth';
import type { ComboOption } from '@/components/ui';
import { useAsync } from './useAsync';

const byName = (a: Subject, b: Subject) => a.name.localeCompare(b.name);

/** Subjects of a school with dropdown options (active only by default) and a name lookup. */
export function useSubjects(schoolId: number | null) {
  const query = useAsync(async () => (schoolId ? academicsApi.subjects(schoolId) : []), [schoolId]);
  return useMemo(() => {
    const rows = (query.data ?? []).slice().sort(byName);
    const label = (s: Subject) => (s.code ? `${s.name} (${s.code})` : s.name);
    return {
      ...query,
      rows,
      options: (includeInactive = false): ComboOption[] =>
        rows.filter((s) => includeInactive || s.is_active).map((s) => ({ value: String(s.id), label: label(s) })),
      name: (id: number | null | undefined) => rows.find((s) => s.id === id)?.name ?? (id ? `Subject #${id}` : ''),
      find: (id: number | null | undefined) => rows.find((s) => s.id === id) ?? null,
    };
  }, [query]);
}

/** Active teacher-subject assignments of a school. */
export function useAssignments(schoolId: number | null) {
  const query = useAsync(async () => (schoolId ? academicsApi.assignments(schoolId) : []), [schoolId]);
  return useMemo(() => {
    const rows: TeacherSubject[] = query.data ?? [];
    return {
      ...query,
      rows,
      ofClass: (classroom: number | null | undefined) => rows.filter((r) => r.classroom === classroom),
      ofTeacher: (teacher: number | null | undefined) => rows.filter((r) => r.teacher === teacher),
      find: (id: number | null | undefined) => rows.find((r) => r.id === id) ?? null,
    };
  }, [query]);
}

/**
 * For a signed-in student: their own student record (standard, division, year, classroom),
 * read with student_retrieve and the profile id of the login. Null for other roles.
 */
export function useMyStudent() {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const query = useAsync(async (): Promise<Student | null> => {
    if (!isStudent || !user?.profile_id || !user.school) return null;
    return (await studentsApi.get(user.profile_id, user.school)).data;
  }, [isStudent, user?.profile_id, user?.school]);
  return { ...query, isStudent };
}

/**
 * The teacher profile id of the signed-in teacher (null for other roles). Teachers may only
 * send their own id on write endpoints (backend rule).
 */
export function useMyTeacherId(): number | null {
  const { user } = useAuth();
  return user?.role === 'TEACHER' ? (user.profile_id ?? null) : null;
}

/**
 * Fixed colour per subject (by id), from a palette that keeps text readable.
 * The same subject has the same colour in every timetable.
 */
export const SUBJECT_COLORS = [
  'bg-indigo-50 text-indigo-800 ring-indigo-200',
  'bg-emerald-50 text-emerald-800 ring-emerald-200',
  'bg-amber-50 text-amber-800 ring-amber-200',
  'bg-sky-50 text-sky-800 ring-sky-200',
  'bg-rose-50 text-rose-800 ring-rose-200',
  'bg-violet-50 text-violet-800 ring-violet-200',
  'bg-teal-50 text-teal-800 ring-teal-200',
  'bg-orange-50 text-orange-800 ring-orange-200',
  'bg-lime-50 text-lime-800 ring-lime-200',
  'bg-fuchsia-50 text-fuchsia-800 ring-fuchsia-200',
  'bg-cyan-50 text-cyan-800 ring-cyan-200',
  'bg-pink-50 text-pink-800 ring-pink-200',
] as const;

export function subjectColor(key: number | string | null | undefined): string {
  if (key === null || key === undefined || key === '') return 'bg-slate-50 text-slate-700 ring-slate-200';
  const n = typeof key === 'number' ? key : Array.from(String(key)).reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return SUBJECT_COLORS[Math.abs(n) % SUBJECT_COLORS.length];
}
