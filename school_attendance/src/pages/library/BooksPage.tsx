import { BookCopy, BookOpen, BookX, Library, Trash2 } from 'lucide-react';
import { libraryApi, type Book } from '@/api/library';
import { Alert } from '@/components/ui';
import { ConfirmIconButton, CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useSubjects } from '@/hooks/useAcademics';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { decimal, wholeNumber } from '@/utils/validators';
import { SummaryCards } from '../attendance/AttendanceBits';
import { AvailabilityBadge, LibraryTabs } from './LibraryBits';
import { useLibrary } from './useLibrary';

export function BooksPage() {
  useDocumentTitle('Library');
  return <RequireSchool>{(schoolId) => <Books schoolId={schoolId} />}</RequireSchool>;
}

const ISBN_RE = /^[0-9X-]{10,13}$/i;

/**
 * Book catalogue. Total and available copies are the backend's numbers: issuing lowers
 * "available" by one per book; returning does not raise it again (see BATCH_FE_6.md), so staff
 * can correct "available" here after a return.
 */
function Books({ schoolId }: { schoolId: number }) {
  const { can, role } = usePermissions();
  const staff = role !== 'STUDENT';
  const lib = useLibrary(schoolId, staff && can('library/issue/get-by-school/'));
  const subjects = useSubjects(staff ? schoolId : null);
  const totalCopies = lib.books.reduce((n, b) => n + b.total_copies, 0);
  const available = lib.books.reduce((n, b) => n + b.available_copies, 0);
  const out = lib.issues.filter((i) => !i.return_date).reduce((n, i) => n + i.books.length, 0);

  return (
    <CrudPage<Book>
      title="Library"
      description={staff ? 'Book catalogue with copies and availability.' : 'Books in the school library.'}
      noun="book"
      deps={[schoolId]}
      load={() => libraryApi.books(schoolId)}
      rowKey={(b) => b.id}
      sort={(a, b) => a.title.localeCompare(b.title)}
      searchText={(b) => `${b.title} ${b.author} ${b.isbn} ${b.publisher} ${lib.categoryName(b.category)}`}
      intro={
        <>
          <LibraryTabs />
          {staff && (
            <SummaryCards
              items={[
                { label: 'Titles', value: lib.books.length, icon: <Library className="h-5 w-5" /> },
                { label: 'Total copies', value: totalCopies, tone: 'sky', icon: <BookCopy className="h-5 w-5" /> },
                { label: 'Available copies', value: available, tone: 'emerald', icon: <BookOpen className="h-5 w-5" /> },
                { label: 'Out on loan', value: lib.loading ? '…' : out, tone: 'amber', icon: <BookX className="h-5 w-5" />, hint: 'Books in issues not yet returned' },
              ]}
            />
          )}
          {staff && lib.categories.length === 0 && !lib.loading && can('library/category/create/') && (
            <Alert tone="info" className="mb-4">
              Add a category first (Categories tab): the backend needs one for every book.
            </Alert>
          )}
        </>
      }
      columns={[
        {
          key: 'title',
          header: 'Book',
          sortValue: (b) => b.title,
          render: (b) => (
            <div>
              <p className="font-medium text-slate-900">{b.title}</p>
              <p className="text-xs text-slate-500">{[b.author, b.edition && `${b.edition} ed.`].filter(Boolean).join(' · ')}</p>
            </div>
          ),
        },
        { key: 'isbn', header: 'ISBN', hideOnMobile: true },
        { key: 'category', header: 'Category', render: (b) => lib.categoryName(b.category) || '-', hideOnMobile: true },
        { key: 'publisher', header: 'Publisher', hideOnMobile: true },
        { key: 'available', header: 'Availability', sortValue: (b) => b.available_copies, render: (b) => <AvailabilityBadge available={b.available_copies} total={b.total_copies} /> },
      ]}
      fields={(row) => [
        { name: 'title', label: 'Title', required: true, maxLength: 255, wide: true },
        { name: 'author', label: 'Author', required: true, maxLength: 255 },
        { name: 'isbn', label: 'ISBN', required: true, maxLength: 13, upper: true, check: (v) => (ISBN_RE.test(v.trim()) ? null : 'Enter a 10 or 13 character ISBN.') },
        { name: 'category', label: 'Category', type: 'select', required: true, options: lib.categories.map((c) => ({ value: String(c.id), label: c.name })) },
        { name: 'subject', label: 'Subject', type: 'combobox', options: subjects.options() },
        { name: 'publisher', label: 'Publisher', maxLength: 255 },
        { name: 'edition', label: 'Edition', maxLength: 50 },
        { name: 'language', label: 'Language', maxLength: 50 },
        { name: 'price', label: 'Price (₹)', inputMode: 'decimal', validators: [decimal] },
        { name: 'total_copies', label: 'Total copies', required: true, inputMode: 'numeric', validators: [wholeNumber], check: (v) => (Number(v) < 1 ? 'At least 1.' : null) },
        {
          name: 'available_copies',
          label: 'Available copies',
          required: true,
          inputMode: 'numeric',
          validators: [wholeNumber],
          hint: row ? 'Correct this after books come back: the backend does not add returned copies.' : undefined,
          check: (v, all) => (Number(v) > Number(all.total_copies) ? 'Cannot be more than the total copies.' : null),
        },
      ]}
      toValues={(b) => ({
        title: b?.title ?? '',
        author: b?.author ?? '',
        isbn: b?.isbn ?? '',
        category: b?.category ? String(b.category) : '',
        subject: b?.subject ? String(b.subject) : '',
        publisher: b?.publisher ?? '',
        edition: b?.edition ?? '',
        language: b?.language ?? 'English',
        price: b ? String(b.price) : '',
        total_copies: String(b?.total_copies ?? 1),
        available_copies: String(b?.available_copies ?? 1),
      })}
      create={
        can('library/book/create/')
          ? async (v) => {
              await libraryApi.createBook({ school: schoolId, ...toBook(v) });
              lib.reload();
            }
          : undefined
      }
      update={
        can('library/book/update/')
          ? async (row, v) => {
              await libraryApi.updateBook({ id: row.id, ...toBook(v) });
              lib.reload();
            }
          : undefined
      }
      rowActions={(b, reload) =>
        can('library/book/delete/') && (
          <ConfirmIconButton
            label="Remove book"
            icon={<Trash2 className="h-4 w-4" />}
            title="Remove this book?"
            message={`${b.title} will be hidden from the catalogue (soft delete).`}
            confirmLabel="Remove"
            success="Book removed"
            action={() => libraryApi.deleteBook(b.id)}
            onDone={() => {
              reload();
              lib.reload();
            }}
          />
        )
      }
    />
  );
}

function toBook(v: Record<string, string>) {
  return {
    title: v.title.trim(),
    author: v.author.trim(),
    isbn: v.isbn.trim().toUpperCase(),
    category: Number(v.category),
    // book/update refuses an empty subject ('Invalid subject ID'), so leave it out when not set.
    ...(v.subject ? { subject: Number(v.subject) } : {}),
    publisher: v.publisher.trim(),
    edition: v.edition.trim(),
    language: v.language.trim() || 'English',
    price: v.price.trim() || '0',
    total_copies: Number(v.total_copies),
    available_copies: Number(v.available_copies),
  };
}

