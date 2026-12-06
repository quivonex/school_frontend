import { useMemo, useState } from 'react';
import { BookCopy, BookOpen, CircleAlert, IndianRupee } from 'lucide-react';
import { daysOverdue, issueState, type BookIssue } from '@/api/library';
import { Card, CardBody, CardHeader, Combobox, EmptyState, ErrorState, FormField, PageHeader, PageLoader, Select } from '@/components/ui';
import { DataTable, type Column } from '@/components/data';
import { RequireSchool } from '@/school/RequireSchool';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrency, formatDate } from '@/utils/format';
import { SummaryCards } from '../attendance/AttendanceBits';
import { todayIso } from '../attendance/attendanceCodes';
import { sumAmounts } from '../fees/feeUtils';
import { IssueStateBadge, LibraryTabs } from './LibraryBits';
import { useLibrary } from './useLibrary';

export function LibraryReportsPage() {
  useDocumentTitle('Library reports');
  return <RequireSchool>{(schoolId) => <Reports schoolId={schoolId} />}</RequireSchool>;
}

/** Totals from the complete book and issue lists, the overdue list and borrowing history per person. */
function Reports({ schoolId }: { schoolId: number }) {
  const lib = useLibrary(schoolId, true);
  const today = todayIso();
  const [kind, setKind] = useState<'student' | 'teacher'>('student');
  const [person, setPerson] = useState('');
  const overdue = useMemo(() => lib.issues.filter((i) => issueState(i, today) === 'overdue').sort((a, b) => String(a.due_date).localeCompare(String(b.due_date))), [lib.issues, today]);
  const history = useMemo(
    () => (person ? lib.issues.filter((i) => i.member_type === kind && (kind === 'student' ? i.student : i.teacher) === Number(person)).sort((a, b) => b.issue_date.localeCompare(a.issue_date)) : []),
    [lib.issues, kind, person],
  );

  if (lib.loading) return <PageLoader />;
  if (lib.error) return <ErrorState message={lib.error} onRetry={lib.reload} />;

  const columns: Column<BookIssue>[] = [
    { key: 'member', header: 'Borrower', render: (i) => lib.memberName(i) },
    { key: 'books', header: 'Books', render: (i) => i.books.map(lib.bookTitle).join(', ') },
    { key: 'issue_date', header: 'Issued', render: (i) => formatDate(i.issue_date) },
    { key: 'due_date', header: 'Due', render: (i) => (i.due_date ? formatDate(i.due_date) : '-') },
    { key: 'state', header: 'Status', render: (i) => <IssueStateBadge state={issueState(i, today)} days={daysOverdue(i, today)} /> },
  ];

  return (
    <>
      <PageHeader title="Library reports" description="Built from the complete book and issue lists of the school." />
      <LibraryTabs />
      <SummaryCards
        items={[
          { label: 'Total copies', value: lib.books.reduce((n, b) => n + b.total_copies, 0), icon: <BookCopy className="h-5 w-5" />, hint: `${lib.books.length} titles` },
          { label: 'Available copies', value: lib.books.reduce((n, b) => n + b.available_copies, 0), tone: 'emerald', icon: <BookOpen className="h-5 w-5" /> },
          { label: 'Overdue issues', value: overdue.length, tone: 'rose', icon: <CircleAlert className="h-5 w-5" /> },
          { label: 'Fines recorded', value: formatCurrency(sumAmounts(lib.issues.map((i) => i.fine))), tone: 'amber', icon: <IndianRupee className="h-5 w-5" />, hint: 'Typed by staff on return' },
        ]}
      />
      <Card className="mb-5">
        <CardHeader title="Overdue" description="Not returned and past the due date." />
        <DataTable columns={columns} rows={overdue} rowKey={(i) => i.id} emptyTitle="Nothing is overdue" />
      </Card>
      <Card>
        <CardHeader title="Borrowing history" />
        <CardBody className="grid gap-4 sm:grid-cols-3">
          <FormField label="Borrower type">
            <Select
              value={kind}
              onChange={(e) => {
                setKind(e.target.value as 'student' | 'teacher');
                setPerson('');
              }}
              options={[
                { value: 'student', label: 'Student' },
                { value: 'teacher', label: 'Teacher' },
              ]}
            />
          </FormField>
          <FormField label={kind === 'student' ? 'Student' : 'Teacher'}>
            <Combobox value={person} onChange={setPerson} options={kind === 'student' ? lib.studentOptions : lib.teachers.options} />
          </FormField>
        </CardBody>
        {person ? <DataTable columns={columns} rows={history} rowKey={(i) => i.id} emptyTitle="No books borrowed" /> : <EmptyState title="Choose a borrower" />}
      </Card>
    </>
  );
}
