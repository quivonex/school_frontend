/**
 * library app (library/): categories, books and issues.
 *
 * Notes from library/views.py and models.py:
 * - issue/create takes a list of book ids (`books`) and lowers each book's available_copies by
 *   one, without checking that a copy is left (available_copies is a positive integer, so
 *   issuing a book with 0 copies fails on the server). The form only offers available books.
 * - Returning is issue/update with `return_date` (and an optional `fine` typed by staff).
 *   The backend does NOT add the copies back to available_copies, and it never calculates fines.
 * - issue_date is set by the server (today). There is no renewal endpoint; the due date can be
 *   changed with issue/update.
 * - Replies are {data: ...} or a plain error object.
 */
import { api } from './client';
import { listOrEmpty } from './lists';
import type { Filters } from './schools';

export interface BookCategory {
  id: number;
  school: number | null;
  name: string;
  is_active: boolean;
}

export interface Book {
  id: number;
  school: number | null;
  title: string;
  author: string;
  isbn: string;
  category: number | null;
  publisher: string;
  edition: string;
  price: string;
  subject: number | null;
  language: string;
  total_copies: number;
  available_copies: number;
  is_active: boolean;
}

export const MEMBER_TYPES = [
  { value: 'student', label: 'Student' },
  { value: 'teacher', label: 'Teacher' },
  { value: 'Parents', label: 'Parent' },
  { value: 'other', label: 'Other' },
] as const;

export interface BookIssue {
  id: number;
  school: number | null;
  name: string | null;
  member_type: 'student' | 'teacher' | 'other' | 'Parents';
  student: number | null;
  teacher: number | null;
  books: number[];
  issue_date: string;
  due_date: string | null;
  return_date: string | null;
  fine: string;
  is_active: boolean;
}

export const libraryApi = {
  categories: (school: number) => listOrEmpty<BookCategory>('library/category/get-by-school/', { school_id: school }),
  createCategory: (school: number, name: string) => api.post<BookCategory>('library/category/create/', { school, name }),
  updateCategory: (id: number, name: string) => api.post<BookCategory>('library/category/update/', { id, name }),
  deleteCategory: (id: number) => api.post('library/category/delete/', { id }),

  books: (school: number) => listOrEmpty<Book>('library/book/get-by-school/', { school_id: school }),
  createBook: (payload: Omit<Book, 'id' | 'is_active' | 'subject'> & { subject?: number }) => api.post<Book>('library/book/create/', payload),
  updateBook: (payload: Partial<Omit<Book, 'subject'>> & { id: number; subject?: number }) => api.post<Book>('library/book/update/', payload),
  deleteBook: (id: number) => api.post('library/book/delete/', { id }),

  /** Every active issue of the school (complete list). */
  issues: (school: number) => listOrEmpty<BookIssue>('library/issue/get-by-school/', { school_id: school }),
  filterIssues: async (filters: Filters) => (await api.post<BookIssue[]>('library/issue_filter/', { filters })).data ?? [],
  issue: (payload: { school: number; member_type: string; student?: number; teacher?: number; name?: string; books: number[]; due_date: string }) =>
    api.post<BookIssue>('library/issue/create/', payload),
  updateIssue: (payload: { id: number; due_date?: string; return_date?: string; fine?: string }) => api.post<BookIssue>('library/issue/update/', payload),
  deleteIssue: (id: number) => api.post('library/issue/delete/', { id }),
};

export type IssueState = 'returned' | 'overdue' | 'issued';

/** Returned when a return date is set; overdue when the due date has passed without one. */
export function issueState(issue: Pick<BookIssue, 'return_date' | 'due_date'>, today: string): IssueState {
  if (issue.return_date) return 'returned';
  if (issue.due_date && issue.due_date < today) return 'overdue';
  return 'issued';
}

/** Whole days between the due date and today (0 when not overdue). Shown only; no fine is computed. */
export function daysOverdue(issue: Pick<BookIssue, 'return_date' | 'due_date'>, today: string): number {
  if (issue.return_date || !issue.due_date || issue.due_date >= today) return 0;
  return Math.round((new Date(`${today}T00:00:00Z`).getTime() - new Date(`${issue.due_date}T00:00:00Z`).getTime()) / 86_400_000);
}
