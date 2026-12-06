/**
 * The backend has no list endpoint for teacher salary details or for the school's deduction
 * settings, only "retrieve by id". The ids this browser created or opened are remembered
 * here so the screens can find them again. This is a convenience only; the records live on
 * the server and can always be opened by id.
 */
const read = (key: string): Record<string, number> => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
};
const write = (key: string, value: Record<string, number>) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: nothing to do */
  }
};

export const salaryIds = {
  key: (teacherId: number) => `teacher.salary.${teacherId}`,
  get: (teacherId: number, year: number): number | null => read(salaryIds.key(teacherId))[String(year)] ?? null,
  set: (teacherId: number, year: number, id: number) => write(salaryIds.key(teacherId), { ...read(salaryIds.key(teacherId)), [String(year)]: id }),
  remove: (teacherId: number, year: number) => {
    const all = read(salaryIds.key(teacherId));
    delete all[String(year)];
    write(salaryIds.key(teacherId), all);
  },
};

export const deductionIds = {
  key: 'school.deductions',
  get: (schoolId: number): number | null => read(deductionIds.key)[String(schoolId)] ?? null,
  set: (schoolId: number, id: number) => write(deductionIds.key, { ...read(deductionIds.key), [String(schoolId)]: id }),
};
