/** Date rules and status of homework (the backend stores the dates as given; these checks run in the form). */
export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Due date may not be before the assigned date. */
export function dueDateError(assigned: string, due: string): string | null {
  if (!assigned || !due) return null;
  return due < assigned ? 'Due date cannot be before the assigned date.' : null;
}

export type HomeworkStatus = 'overdue' | 'today' | 'upcoming';

export function homeworkStatus(due: string, today = todayIso()): HomeworkStatus {
  if (due < today) return 'overdue';
  if (due === today) return 'today';
  return 'upcoming';
}

export const STATUS_LABEL: Record<HomeworkStatus, string> = { overdue: 'Past due', today: 'Due today', upcoming: 'Upcoming' };
export const STATUS_TONE: Record<HomeworkStatus, 'neutral' | 'warning' | 'success'> = { overdue: 'neutral', today: 'warning', upcoming: 'success' };
