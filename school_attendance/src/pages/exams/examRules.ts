/** Checks and labels for exams, papers and the exam timetable (form-side; the backend stores what it is given). */
import type { Exam, ExamTimetableRow } from '@/api/exams';

export type ExamStatus = 'upcoming' | 'ongoing' | 'completed';

export function examStatus(exam: Pick<Exam, 'start_date' | 'end_date'>, today: string): ExamStatus {
  if (today < exam.start_date) return 'upcoming';
  if (today > exam.end_date) return 'completed';
  return 'ongoing';
}
export const EXAM_STATUS_LABEL: Record<ExamStatus, string> = { upcoming: 'Upcoming', ongoing: 'In progress', completed: 'Completed' };
export const EXAM_STATUS_TONE: Record<ExamStatus, 'primary' | 'warning' | 'neutral'> = { upcoming: 'primary', ongoing: 'warning', completed: 'neutral' };

export const endDateError = (start: string, end: string) => (start && end && end < start ? 'End date cannot be before the start date.' : null);
export const endTimeError = (start: string, end: string) => (start && end && end <= start ? 'End time must be after the start time.' : null);

/** A paper date outside the exam's dates. */
export function dateOutsideExam(date: string, exam: Pick<Exam, 'start_date' | 'end_date'> | null): string | null {
  if (!date || !exam) return null;
  return date < exam.start_date || date > exam.end_date ? `Outside the exam dates (${exam.start_date} to ${exam.end_date}).` : null;
}

/**
 * exam_date is unique in the backend table (marksheet.Timetable), so two papers cannot share a
 * date. Returns the row already using the date, among the rows we can see.
 */
export function dateTaken(rows: ExamTimetableRow[], date: string, exceptId?: number): ExamTimetableRow | null {
  return rows.find((r) => r.exam_date === date && r.id !== exceptId && r.is_active !== false) ?? null;
}

/** Marks must be whole numbers from 0 to the paper's total. Empty means "not entered". */
export function marksError(value: string, total: number): string | null {
  if (value.trim() === '') return null;
  if (!/^\d+$/.test(value.trim())) return 'Whole number';
  const n = Number(value);
  return n > total ? `Max ${total}` : null;
}
