import { useMemo, useState } from 'react';
import { CalendarClock, Plus, Trash2, Undo2 } from 'lucide-react';
import { MEMBER_TYPES, daysOverdue, issueState, libraryApi, type BookIssue } from '@/api/library';
import { Button, Checkbox, FormField, IconButton, PageHeader, Select, useToast } from '@/components/ui';
import { ConfirmIconButton, DataTable, Pagination, SearchInput, TableCard, useClientTable, type Column } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrency, formatDate } from '@/utils/format';
import { decimal } from '@/utils/validators';
import { todayIso } from '../attendance/attendanceCodes';
import { IssueStateBadge, LibraryTabs } from './LibraryBits';
import { useLibrary } from './useLibrary';

export function LibraryIssuesPage() {
  useDocumentTitle('Issue & return');
  return <RequireSchool>{(schoolId) => <Issues schoolId={schoolId} />}</RequireSchool>;
}

/**
 * Issues of the school (complete list from issue/get-by-school). Only books with an available
 * copy can be chosen, because the backend lowers available_copies without checking.
 * Fines are typed by staff on return; the backend calculates none.
 */
function Issues({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const lib = useLibrary(schoolId, true);
  const today = todayIso();
  const [state, setState] = useState('open');
  const [member, setMember] = useState('');
  const [issuing, setIssuing] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [returning, setReturning] = useState<BookIssue | null>(null);
  const [extending, setExtending] = useState<BookIssue | null>(null);

  const rows = useMemo(
    () =>
      lib.issues
        .filter((i) => {
          const s = issueState(i, today);
          return state === 'open' ? s !== 'returned' : state ? s === state : true;
        })
        .filter((i) => (member ? i.member_type === member : true))
        .sort((a, b) => b.issue_date.localeCompare(a.issue_date) || b.id - a.id),
    [lib.issues, state, member, today],
  );
  const table = useClientTable(rows, (i) => `${lib.memberName(i)} ${i.books.map(lib.bookTitle).join(' ')}`, 25);
  const availableBooks = lib.books.filter((b) => b.available_copies > 0);

  const columns: Column<BookIssue>[] = [
    {
      key: 'member',
      header: 'Borrower',
      render: (i) => (
        <div>
          <p className="font-medium text-slate-900">{lib.memberName(i)}</p>
          <p className="text-xs capitalize text-slate-500">{MEMBER_TYPES.find((m) => m.value === i.member_type)?.label ?? i.member_type}</p>
        </div>
      ),
      sortValue: (i) => lib.memberName(i),
    },
    { key: 'books', header: 'Books', render: (i) => <span className="line-clamp-2">{i.books.map(lib.bookTitle).join(', ')}</span> },
    { key: 'issue_date', header: 'Issued', render: (i) => formatDate(i.issue_date), sortValue: (i) => i.issue_date },
    { key: 'due_date', header: 'Due', render: (i) => (i.due_date ? formatDate(i.due_date) : '-'), sortValue: (i) => i.due_date },
    { key: 'return_date', header: 'Returned', hideOnMobile: true, render: (i) => (i.return_date ? formatDate(i.return_date) : '-') },
    { key: 'fine', header: 'Fine', align: 'right', hideOnMobile: true, render: (i) => (Number(i.fine) ? formatCurrency(i.fine) : '-') },
    { key: 'state', header: 'Status', render: (i) => <IssueStateBadge state={issueState(i, today)} days={daysOverdue(i, today)} /> },
  ];

  return (
    <>
      <PageHeader
        title="Issue & return"
        description="Books lent to students, teachers and others."
        actions={
          can('library/issue/create/') && (
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setPicked([]);
                setIssuing(true);
              }}
            >
              Issue books
            </Button>
          )
        }
      />
      <LibraryTabs />
      <TableCard
        toolbar={
          <>
            <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search borrower or book" className="w-full sm:w-64" />
            <Select
              className="sm:w-40"
              value={state}
              onChange={(e) => setState(e.target.value)}
              options={[
                { value: 'open', label: 'Not returned' },
                { value: 'overdue', label: 'Overdue' },
                { value: 'issued', label: 'Issued, not due' },
                { value: 'returned', label: 'Returned' },
              ]}
              placeholder="All"
              aria-label="Status"
            />
            <Select className="sm:w-36" value={member} onChange={(e) => setMember(e.target.value)} options={MEMBER_TYPES.map((m) => ({ value: m.value, label: m.label }))} placeholder="All borrowers" aria-label="Borrower type" />
          </>
        }
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable
          columns={columns}
          rows={table.pageRows}
          rowKey={(i) => i.id}
          loading={lib.loading}
          error={lib.error}
          onRetry={lib.reload}
          emptyTitle="No issues"
          actions={(i) => (
            <div className="flex gap-1">
              {!i.return_date && can('library/issue/update/') && (
                <>
                  <Button size="sm" variant="outline" leftIcon={<Undo2 className="h-4 w-4" />} onClick={() => setReturning(i)}>
                    Return
                  </Button>
                  <IconButton label="Change due date" icon={<CalendarClock className="h-4 w-4" />} onClick={() => setExtending(i)} />
                </>
              )}
              {can('library/issue/delete/') && (
                <ConfirmIconButton
                  label="Delete issue"
                  icon={<Trash2 className="h-4 w-4" />}
                  title="Delete this issue record?"
                  message="The record is hidden (soft delete). Available copies are not changed by the backend."
                  confirmLabel="Delete"
                  success="Issue deleted"
                  action={() => libraryApi.deleteIssue(i.id)}
                  onDone={lib.reload}
                />
              )}
            </div>
          )}
        />
      </TableCard>

      <EntityFormModal
        open={issuing}
        title="Issue books"
        submitLabel="Issue"
        initialValues={{ member_type: 'student', student: '', teacher: '', name: '', due_date: '' }}
        fields={(v) => [
          { name: 'member_type', label: 'Borrower type', type: 'select', required: true, options: MEMBER_TYPES.map((m) => ({ value: m.value, label: m.label })) },
          { name: 'student', label: 'Student', type: 'combobox', required: v.member_type === 'student', options: lib.studentOptions, hidden: v.member_type !== 'student' },
          { name: 'teacher', label: 'Teacher', type: 'combobox', required: v.member_type === 'teacher', options: lib.teachers.options, hidden: v.member_type !== 'teacher' },
          { name: 'name', label: 'Borrower name', required: v.member_type !== 'student' && v.member_type !== 'teacher', maxLength: 100, hidden: v.member_type === 'student' || v.member_type === 'teacher' },
          { name: 'due_date', label: 'Due date', type: 'date', required: true, check: (d) => (d && d < today ? 'The due date cannot be in the past.' : null) },
        ]}
        onClose={() => setIssuing(false)}
        onSubmit={async (v) => {
          if (picked.length === 0) throw new Error('Choose at least one book.');
          // Re-check against the latest numbers: the backend does not.
          const fresh = await libraryApi.books(schoolId);
          const gone = picked.filter((id) => (fresh.find((b) => b.id === id)?.available_copies ?? 0) < 1);
          if (gone.length) {
            lib.reload();
            throw new Error(`No copy left of: ${gone.map(lib.bookTitle).join(', ')}.`);
          }
          await libraryApi.issue({
            school: schoolId,
            member_type: v.member_type,
            books: picked,
            due_date: v.due_date,
            ...(v.member_type === 'student' ? { student: Number(v.student) } : v.member_type === 'teacher' ? { teacher: Number(v.teacher) } : { name: v.name.trim() }),
          });
          toast.success('Books issued');
          setIssuing(false);
          lib.reload();
        }}
      >
        <FormField label={`Books (${picked.length} selected)`} className="mt-4" hint="Only books with a copy available are listed.">
          <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-3">
            {availableBooks.length === 0 ? (
              <p className="text-sm text-slate-500">No book has a copy available.</p>
            ) : (
              availableBooks.map((b) => (
                <Checkbox
                  key={b.id}
                  label={b.title}
                  description={`${b.author} · ${b.available_copies} available`}
                  checked={picked.includes(b.id)}
                  onChange={(e) => setPicked((list) => (e.target.checked ? [...list, b.id] : list.filter((x) => x !== b.id)))}
                />
              ))
            )}
          </div>
        </FormField>
      </EntityFormModal>

      <EntityFormModal
        open={returning !== null}
        title="Return books"
        description={returning ? `${lib.memberName(returning)} · ${returning.books.map(lib.bookTitle).join(', ')}` : undefined}
        submitLabel="Mark returned"
        size="md"
        initialValues={{ return_date: today, fine: '' }}
        fields={[
          {
            name: 'return_date',
            label: 'Return date',
            type: 'date',
            required: true,
            check: (d) => (d > today ? 'The return date cannot be in the future.' : returning && d < returning.issue_date ? 'The return date is before the issue date.' : null),
          },
          {
            name: 'fine',
            label: 'Fine collected (₹)',
            inputMode: 'decimal',
            validators: [decimal],
            hint: returning && daysOverdue(returning, today) ? `${daysOverdue(returning, today)} day(s) late. The school sets the fine; nothing is calculated.` : 'Optional.',
          },
        ]}
        onClose={() => setReturning(null)}
        onSubmit={async (v) => {
          if (!returning) return;
          await libraryApi.updateIssue({ id: returning.id, return_date: v.return_date, ...(v.fine.trim() ? { fine: v.fine.trim() } : {}) });
          toast.success('Marked as returned', 'Update the books’ available copies if needed (the backend does not add them back).');
          setReturning(null);
          lib.reload();
        }}
      />

      <EntityFormModal
        open={extending !== null}
        title="Change due date"
        size="md"
        initialValues={{ due_date: extending?.due_date ?? today }}
        fields={[{ name: 'due_date', label: 'New due date', type: 'date', required: true, check: (d) => (extending && d < extending.issue_date ? 'Before the issue date.' : null) }]}
        onClose={() => setExtending(null)}
        onSubmit={async (v) => {
          if (!extending) return;
          await libraryApi.updateIssue({ id: extending.id, due_date: v.due_date });
          toast.success('Due date changed');
          setExtending(null);
          lib.reload();
        }}
      />
    </>
  );
}
