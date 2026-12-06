import { useMemo } from 'react';
import { libraryApi, type Book, type BookCategory, type BookIssue } from '@/api/library';
import { studentsApi, type Student } from '@/api/students';
import { useAsync } from '@/hooks/useAsync';
import { useTeacherNames } from '@/hooks/useSchoolData';

/** Books, categories and (for staff) issues and members of a school; every list is complete. */
export function useLibrary(schoolId: number, withIssues: boolean) {
  const query = useAsync(async () => {
    const [books, categories, issues, students] = await Promise.all([
      libraryApi.books(schoolId),
      withIssues ? libraryApi.categories(schoolId) : Promise.resolve([] as BookCategory[]),
      withIssues ? libraryApi.issues(schoolId) : Promise.resolve([] as BookIssue[]),
      withIssues ? studentsApi.filter({ school: schoolId }).then((r) => r.data ?? []) : Promise.resolve([] as Student[]),
    ]);
    return { books, categories, issues, students };
  }, [schoolId, withIssues]);
  const teachers = useTeacherNames(withIssues ? schoolId : null);
  return useMemo(() => {
    const books: Book[] = query.data?.books ?? [];
    const categories: BookCategory[] = query.data?.categories ?? [];
    const issues: BookIssue[] = query.data?.issues ?? [];
    const students: Student[] = query.data?.students ?? [];
    const studentName = (id: number | null) => {
      const s = students.find((x) => x.id === id);
      return s ? `${[s.first_name, s.last_name].filter(Boolean).join(' ')} (${s.standard}-${s.division})` : id ? `Student #${id}` : '';
    };
    return {
      ...query,
      loading: query.loading || teachers.loading,
      books,
      categories,
      issues,
      students,
      teachers,
      bookTitle: (id: number) => books.find((b) => b.id === id)?.title ?? `Book #${id}`,
      categoryName: (id: number | null) => categories.find((c) => c.id === id)?.name ?? '',
      memberName: (i: BookIssue) =>
        i.member_type === 'student' ? studentName(i.student) : i.member_type === 'teacher' ? teachers.name(i.teacher) || `Teacher #${i.teacher}` : i.name || '-',
      studentOptions: students.filter((s) => s.is_active).map((s) => ({ value: String(s.id), label: [s.first_name, s.last_name].filter(Boolean).join(' '), description: `${s.standard} - ${s.division} · Roll ${s.roll_number}` })),
    };
  }, [query, teachers]);
}
